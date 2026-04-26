import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { logout } from '../services/authService';
import { getUserProfile, getTransactions, addTransaction, updateUserProfile, sendMoney } from '../services/firestoreService';
import { motion } from 'motion/react';
import { 
  LogOut, 
  CreditCard, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Plus, 
  History, 
  TrendingUp,
  Search,
  Bell,
  Menu,
  User as UserIcon,
  Phone,
  Building,
  Hash,
  X
} from 'lucide-react';

interface DashboardProps {
  user: User;
}

export default function Dashboard({ user }: DashboardProps) {
  const [profile, setProfile] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  
  // Profile form state
  const [phone, setPhone] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [displayName, setDisplayName] = useState('');
  
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [description, setDescription] = useState('');
  
  // Send money state
  const [recipientAccount, setRecipientAccount] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [sendPin, setSendPin] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const [newPin, setNewPin] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      const data = await getUserProfile(user.uid);
      setProfile(data);
      if (data) {
        setPhone(data.phoneNumber || '');
        setBankName(data.bankName || '');
        setAccountNumber(data.accountNumber || '');
        setDisplayName(data.displayName || user.displayName || '');
      }
    };
    fetchProfile();

    const unsubscribe = getTransactions(user.uid, (data) => {
      setTransactions(data.sort((a, b) => b.timestamp?.seconds - a.timestamp?.seconds));
    });

    return () => unsubscribe();
  }, [user.uid]);

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    await addTransaction(user.uid, {
      amount: parseFloat(amount),
      type,
      description,
      category: 'General'
    });
    setShowAddModal(false);
    setAmount('');
    setDescription('');
    // Refresh profile to get new balance
    const data = await getUserProfile(user.uid);
    setProfile(data);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const updateData: any = {
      displayName,
      phoneNumber: phone,
      bankName,
      accountNumber
    };
    
    if (newPin && newPin.length === 4) {
      updateData.transactionPin = newPin;
    }

    await updateUserProfile(user.uid, updateData);
    setShowProfileModal(false);
    setNewPin('');
    const data = await getUserProfile(user.uid);
    setProfile(data);
  };

  const handleSendMoney = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSendError('');
    try {
      await sendMoney(user.uid, recipientAccount, parseFloat(sendAmount), sendPin);
      setShowSendModal(false);
      setRecipientAccount('');
      setSendAmount('');
      setSendPin('');
      // Force profile update
      const data = await getUserProfile(user.uid);
      setProfile(data);
    } catch (err: any) {
      setSendError(err.message || 'Transfer failed');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen text-white pb-20 relative overflow-hidden">
      {/* Header */}
      <header className="p-6 flex items-center justify-between sticky top-0 z-20 backdrop-blur-md bg-slate-950/20">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 gradient-btn rounded-xl flex items-center justify-center border border-white/20">
            <span className="text-white font-bold">{user.displayName?.charAt(0) || 'U'}</span>
          </div>
          <div>
            <p className="text-[10px] text-white/40 font-bold tracking-widest uppercase">Member</p>
            <h2 className="font-bold text-base leading-none mt-1">{user.displayName || 'User'}</h2>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button className="p-2.5 glass-card rounded-xl text-white/60 hover:text-white transition-colors">
            <Bell size={20} />
          </button>
          <button onClick={logout} className="p-2.5 glass-card rounded-xl text-white/60 hover:text-red-400 transition-colors">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <main className="px-6 mt-4 space-y-8 relative z-10">
        {/* Card Section */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="glass-card relative h-52 w-full rounded-[32px] p-8 overflow-hidden shadow-2xl border-white/20"
        >
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-white/40 text-[10px] font-bold uppercase tracking-[0.2em]">Total Balance</p>
                <h3 className="text-4xl font-bold mt-1 tracking-tight">
                  <span className="text-white/40 font-medium text-2xl mr-1">$</span>
                  {profile?.balance?.toLocaleString() || '0'}
                  <span className="text-lg opacity-20 ml-1 font-normal">.00</span>
                </h3>
              </div>
              <div className="w-12 h-8 glass-card rounded-lg flex items-center justify-center opacity-40">
                <div className="w-6 h-4 border border-white/40 rounded-sm" />
              </div>
            </div>
            
            <div className="flex items-center space-x-12">
              <div className="group transition-opacity hover:opacity-100 opacity-80">
                <p className="text-[9px] text-emerald-400/60 font-bold uppercase tracking-widest mb-1">Monthly Income</p>
                <div className="flex items-center space-x-1.5">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <ArrowDownLeft size={10} className="text-emerald-400" />
                  </div>
                  <span className="font-bold text-sm">+$8,450</span>
                </div>
              </div>
              <div className="group transition-opacity hover:opacity-100 opacity-80">
                <p className="text-[9px] text-rose-400/60 font-bold uppercase tracking-widest mb-1">Expenditure</p>
                <div className="flex items-center space-x-1.5">
                  <div className="w-5 h-5 rounded-full bg-rose-500/10 flex items-center justify-center">
                    <ArrowUpRight size={10} className="text-rose-400" />
                  </div>
                  <span className="font-bold text-sm">-$2,120</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-3xl -mr-16 -mt-16" />
        </motion.div>

        {/* Quick Actions */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { icon: <Plus size={20} />, label: 'Add', accent: 'group-hover:text-emerald-400', onClick: () => setShowAddModal(true) },
            { icon: <ArrowUpRight size={20} />, label: 'Send', accent: 'group-hover:text-rose-400', onClick: () => setShowSendModal(true) },
            { icon: <UserIcon size={20} />, label: 'Me', accent: 'group-hover:text-amber-400', onClick: () => setShowProfileModal(true) },
            { icon: <TrendingUp size={20} />, label: 'Stats', accent: 'group-hover:text-indigo-400' },
          ].map((action, i) => (
            <button 
              key={i} 
              onClick={action.onClick}
              className="flex flex-col items-center space-y-2 group"
            >
              <div className="glass-card w-14 h-14 rounded-2xl flex items-center justify-center transition-all group-active:scale-95 group-hover:bg-white/10 group-hover:border-white/20">
                <span className={`transition-colors ${action.accent} text-white/60`}>
                  {action.icon}
                </span>
              </div>
              <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">{action.label}</span>
            </button>
          ))}
        </div>

        {/* Transactions */}
        <section className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-bold text-lg text-white/90 tracking-tight flex items-center space-x-2">
              <History size={18} className="text-white/20" />
              <span>Recent Activity</span>
            </h3>
            <button className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest hover:text-indigo-300 transition-colors">See History</button>
          </div>

          <div className="space-y-3">
            {transactions.length === 0 ? (
              <div className="py-16 glass-card rounded-[32px] flex flex-col items-center justify-center text-white/20">
                <History size={40} className="mb-3 opacity-10" />
                <p className="text-xs font-medium tracking-wide">No activity recorded</p>
              </div>
            ) : (
              transactions.map((tx) => (
                <motion.div 
                  initial={{ x: -10, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  key={tx.id} 
                  className="flex items-center justify-between p-4 glass-card rounded-2xl group transition-all hover:bg-white/[0.08]"
                >
                  <div className="flex items-center space-x-5">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center border transition-colors ${tx.type === 'income' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-white/5 border-white/10 text-white/40'}`}>
                      {tx.type === 'income' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-sm tracking-tight">{tx.description}</h4>
                      <p className="text-[10px] text-white/30 font-bold uppercase tracking-widest mt-0.5">{tx.category} • {tx.timestamp?.toDate().toLocaleDateString()}</p>
                    </div>
                  </div>
                  <span className={`font-bold tabular-nums ${tx.type === 'income' ? 'text-emerald-400' : 'text-white'}`}>
                    {tx.type === 'income' ? '+' : '-'}${tx.amount.toLocaleString()}
                  </span>
                </motion.div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Add Transaction Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 backdrop-blur-md bg-slate-950/40">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card w-full max-w-sm rounded-[40px] p-8 border-white/20"
          >
            <h3 className="text-2xl font-bold mb-6 text-white tracking-tight">New Activity</h3>
            <form onSubmit={handleAddTransaction} className="space-y-8">
              <div className="flex glass-card p-1 rounded-2xl bg-white/5 border-white/10">
                <button
                  type="button"
                  onClick={() => setType('expense')}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${type === 'expense' ? 'bg-white text-slate-950 shadow-lg' : 'text-white/40 hover:text-white'}`}
                >
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => setType('income')}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${type === 'income' ? 'bg-white text-slate-950 shadow-lg' : 'text-white/40 hover:text-white'}`}
                >
                  Income
                </button>
              </div>

              <div className="pb-4 border-b border-white/10">
                <label className="block text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-2 ml-1">Value (USD)</label>
                <div className="flex items-baseline">
                  <span className="text-2xl font-medium text-white/20 mr-2">$</span>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="block w-full text-5xl font-bold bg-transparent focus:outline-none placeholder:text-white/10 tracking-tight"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-2 ml-1">Reference</label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="block w-full py-4 glass-input rounded-2xl px-5 text-sm uppercase tracking-widest font-bold focus:outline-none"
                  placeholder="Memo"
                />
              </div>

              <div className="flex space-x-4 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-4 glass-card rounded-2xl text-white/40 font-bold text-xs uppercase tracking-widest hover:bg-white/5 transition-all"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="flex-1 py-4 gradient-btn text-white font-bold rounded-2xl text-xs uppercase tracking-widest shadow-xl shadow-indigo-500/20"
                >
                  Process
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Profile Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 backdrop-blur-md bg-slate-950/40">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card w-full max-w-sm rounded-[40px] p-8 border-white/20"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white tracking-tight">Identity</h3>
              <button 
                onClick={() => setShowProfileModal(false)}
                className="p-2 hover:bg-white/5 rounded-full text-white/40 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-5">
              <div>
                <label className="block text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-2 ml-1">Full Name</label>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={16} />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="block w-full py-3.5 glass-input rounded-2xl pl-11 pr-4 text-sm font-medium focus:outline-none"
                    placeholder="Full Name"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-2 ml-1">Mobile Contact</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={16} />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="block w-full py-3.5 glass-input rounded-2xl pl-11 pr-4 text-sm font-medium focus:outline-none"
                    placeholder="+1 234 567 890"
                  />
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                  <p className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-3">Linked Bank Account</p>
                  <div className="space-y-3">
                    <div className="relative">
                      <Building className="absolute left-3 top-1/2 -translate-y-1/2 text-white/10" size={14} />
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="block w-full py-2.5 bg-transparent border-b border-white/10 pl-9 text-xs font-semibold focus:outline-none focus:border-indigo-500/50 transition-colors"
                        placeholder="Institution Name"
                      />
                    </div>
                    <div className="relative">
                      <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-white/10" size={14} />
                      <input
                        type="text"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        className="block w-full py-2.5 bg-transparent border-b border-white/10 pl-9 text-xs font-semibold focus:outline-none focus:border-indigo-500/50 transition-colors"
                        placeholder="Account Number"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-2 ml-1">Update Security PIN</label>
                <input
                  type="password"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  className="block w-full py-3.5 glass-input rounded-2xl px-4 text-center text-xl font-bold tracking-[0.5em] focus:outline-none placeholder:text-[10px] placeholder:tracking-normal placeholder:font-normal"
                  placeholder="Enter 4 digits"
                />
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full py-4 gradient-btn text-white font-bold rounded-2xl text-xs uppercase tracking-widest shadow-xl shadow-indigo-500/20"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Send Money Modal */}
      {showSendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 backdrop-blur-md bg-slate-950/40">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card w-full max-w-sm rounded-[40px] p-8 border-white/20"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white tracking-tight">Send Money</h3>
              <button 
                onClick={() => setShowSendModal(false)}
                className="p-2 hover:bg-white/5 rounded-full text-white/40 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSendMoney} className="space-y-6">
              {sendError && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-300 text-xs italic">
                  {sendError}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-2 ml-1">Recipient Account</label>
                <div className="relative">
                  <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={16} />
                  <input
                    type="text"
                    required
                    value={recipientAccount}
                    onChange={(e) => setRecipientAccount(e.target.value)}
                    className="block w-full py-3.5 glass-input rounded-2xl pl-11 pr-4 text-sm font-medium focus:outline-none"
                    placeholder="Enter Account #"
                  />
                </div>
              </div>

              <div className="pb-4 border-b border-white/10">
                <label className="block text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-2 ml-1">Transfer Value</label>
                <div className="flex items-baseline">
                  <span className="text-2xl font-medium text-white/20 mr-2">$</span>
                  <input
                    type="number"
                    required
                    value={sendAmount}
                    onChange={(e) => setSendAmount(e.target.value)}
                    className="block w-full text-5xl font-bold bg-transparent focus:outline-none placeholder:text-white/10 tracking-tight"
                    placeholder="0.00"
                  />
                </div>
                <p className="mt-2 text-[10px] text-white/40 font-medium ml-1">Available: ${profile?.balance?.toLocaleString() || '0'}</p>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-2 ml-1">Enter Transaction PIN</label>
                <input
                  type="password"
                  required
                  maxLength={4}
                  value={sendPin}
                  onChange={(e) => setSendPin(e.target.value)}
                  className="block w-full py-4 bg-white/5 border border-white/10 rounded-2xl text-center text-2xl font-bold tracking-[0.8em] focus:outline-none focus:border-indigo-500/50 transition-colors"
                  placeholder="****"
                />
                <p className="mt-2 text-[10px] text-center text-white/20 italic">Never share your PIN with anyone</p>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full py-4 gradient-btn text-white font-bold rounded-2xl text-xs uppercase tracking-widest shadow-xl shadow-indigo-500/20 disabled:opacity-50"
                >
                  {sending ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span> : 'Send Funds'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
