import { db, auth } from '../firebase';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  onSnapshot,
  runTransaction,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { OperationType } from './authService';

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const createUserProfile = async (userId: string, email: string) => {
  const path = `users/${userId}`;
  try {
    await setDoc(doc(db, path), {
      userId,
      email,
      balance: 1000, // Initial sign-up bonus
      currency: 'USD',
      dailyLimit: 5000, // Default daily limit
      todaySpent: 0,
      lastTransactionAt: null,
      transactionPin: null, // User will set this later
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const getUserProfile = async (userId: string) => {
  const path = `users/${userId}`;
  try {
    const docSnap = await getDoc(doc(db, path));
    return docSnap.exists() ? docSnap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
};

export const updateUserProfile = async (userId: string, data: any) => {
  const path = `users/${userId}`;
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const getTransactions = (userId: string, callback: (transactions: any[]) => void) => {
  const path = `users/${userId}/transactions`;
  const q = query(collection(db, path));
  
  return onSnapshot(q, (snapshot) => {
    const transactions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(transactions);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, path);
  });
};

export const addTransaction = async (userId: string, transaction: any) => {
  const path = `users/${userId}/transactions`;
  try {
    const transactionRef = doc(collection(db, path));
    await setDoc(transactionRef, {
      ...transaction,
      transactionId: transactionRef.id,
      userId,
      timestamp: serverTimestamp(),
    });
    
    // Update user balance (simple version)
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      const currentBalance = userSnap.data().balance;
      const newBalance = transaction.type === 'income' 
        ? currentBalance + transaction.amount 
        : currentBalance - transaction.amount;
      
      await updateDoc(userRef, { balance: newBalance });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const sendMoney = async (senderId: string, recipientAccountNumber: string, amount: number, pin: string) => {
  const usersRef = collection(db, 'users');
  const q = query(usersRef, where('accountNumber', '==', recipientAccountNumber));
  
  try {
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      throw new Error('Recipient account number not found.');
    }

    const recipientDoc = querySnapshot.docs[0];
    const recipientId = recipientDoc.id;

    if (senderId === recipientId) {
      throw new Error('You cannot send money to yourself.');
    }

    await runTransaction(db, async (transaction) => {
      const senderRef = doc(db, 'users', senderId);
      const recipientRef = doc(db, 'users', recipientId);
      
      const senderSnap = await transaction.get(senderRef);
      const recipientSnap = await transaction.get(recipientRef);

      if (!senderSnap.exists() || !recipientSnap.exists()) {
        throw new Error('One of the accounts does not exist.');
      }

      const senderData = senderSnap.data();
      const recipientData = recipientSnap.data();

      // 1. PIN Verification
      if (senderData.transactionPin !== pin) {
        throw new Error('Incorrect Security PIN.');
      }

      // 2. Velocity Check (Fraud detection)
      const now = Date.now();
      const lastTx = senderData.lastTransactionAt?.toMillis() || 0;
      if (now - lastTx < 10000) { // 10 seconds between transactions
        throw new Error('Suspicious activity detected. Please wait 30 seconds.');
      }

      // 3. Balance Check
      const senderBalance = senderData.balance;
      if (senderBalance < amount) {
        throw new Error('Insufficient balance.');
      }

      // 4. Daily Limit Check
      const today = new Date().toDateString();
      const lastTxDate = senderData.lastTransactionAt?.toDate().toDateString();
      let spentToday = lastTxDate === today ? (senderData.todaySpent || 0) : 0;

      if (spentToday + amount > (senderData.dailyLimit || 5000)) {
        throw new Error('Daily transaction limit exceeded.');
      }

      // Update Balances and Security Counters
      transaction.update(senderRef, { 
        balance: senderBalance - amount,
        todaySpent: spentToday + amount,
        lastTransactionAt: serverTimestamp()
      });
      transaction.update(recipientRef, { 
        balance: recipientData.balance + amount 
      });

      // Create Sender Transaction (Immutable Log)
      const senderTxRef = doc(collection(db, `users/${senderId}/transactions`));
      transaction.set(senderTxRef, {
        transactionId: senderTxRef.id,
        userId: senderId,
        amount: amount,
        type: 'expense',
        category: 'Transfer',
        description: `Transfer to ${recipientData.displayName || recipientAccountNumber}`,
        timestamp: serverTimestamp()
      });

      // Create Recipient Transaction (Immutable Log)
      const recipientTxRef = doc(collection(db, `users/${recipientId}/transactions`));
      transaction.set(recipientTxRef, {
        transactionId: recipientTxRef.id,
        userId: recipientId,
        amount: amount,
        type: 'income',
        category: 'Transfer',
        description: `Received from ${senderData.displayName || 'Nexus User'}`,
        timestamp: serverTimestamp()
      });
    });
  } catch (error: any) {
    console.error('Transfer failed:', error);
    throw error;
  }
};
