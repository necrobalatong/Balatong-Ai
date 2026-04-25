import { User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { doc, onSnapshot, query, collection, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/utils';
import { Trophy, Star, CheckCircle, TrendingUp, Sparkles } from 'lucide-react';
import { useLocation } from '../hooks/useLocation';

export function Dashboard({ user }: { user: User }) {
  const [userProfile, setUserProfile] = useState<any>(null);
  const [stats, setStats] = useState({ completed: 0, pending: 0 });
  const { location } = useLocation();

  useEffect(() => {
    if (!user) return;
    
    const unsub = onSnapshot(doc(db, 'users', user.uid), (doc) => {
      setUserProfile(doc.data());
    }, (error) => handleFirestoreError(error, OperationType.GET, `users/${user.uid}`));

    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      try {
        const qComplete = query(collection(db, 'users', user.uid, 'tasks'), where('status', '==', 'completed'));
        const qPending = query(collection(db, 'users', user.uid, 'tasks'), where('status', '==', 'pending'));
        
        const [completeSnap, pendingSnap] = await Promise.all([
          getDocs(qComplete), getDocs(qPending)
        ]);
        
        setStats({
          completed: completeSnap.size,
          pending: pendingSnap.size
        });
      } catch (error) {
        // ignore for now
      }
    };
    fetchStats();
  }, [user]);

  return (
    <div className="max-w-4xl mx-auto space-y-6 lg:space-y-8 animate-in fade-in duration-500">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Good day.</h1>
        <p className="text-gray-500 mt-1">Here is your productivity overview.</p>
      </header>

      {/* Level & XP Widget */}
      <section className="bg-white rounded-3xl p-6 lg:p-8 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center border-4 border-white shadow-md">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Level {userProfile?.level || 1}</h2>
              <p className="text-gray-500 text-sm">Productivity Master</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-2xl font-bold text-gray-900">{userProfile?.xp || 0}</span>
            <span className="text-gray-500 text-sm ml-1">XP</span>
          </div>
        </div>
        
        <div className="relative h-3 bg-gray-100 rounded-full overflow-hidden">
          <div 
            className="absolute top-0 left-0 h-full bg-blue-600 transition-all duration-1000 ease-out"
            style={{ width: `${Math.min(100, ((userProfile?.xp || 0) % 1000) / 10)}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-3 text-right">
          {1000 - ((userProfile?.xp || 0) % 1000)} XP to next level
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Stat Widgets */}
        <div className="bg-white rounded-3xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
          <div className="flex items-center space-x-3 text-gray-500 mb-4">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <h3 className="font-medium text-sm text-gray-700">Completed</h3>
          </div>
          <p className="text-4xl font-light">{stats.completed}</p>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
          <div className="flex items-center space-x-3 text-gray-500 mb-4">
            <TrendingUp className="w-5 h-5 text-orange-500" />
            <h3 className="font-medium text-sm text-gray-700">Pending Tasks</h3>
          </div>
          <p className="text-4xl font-light">{stats.pending}</p>
        </div>
      </div>

      <section className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-3xl p-6 lg:p-8 shadow-sm relative overflow-hidden">
        <Sparkles className="absolute top-6 right-6 w-24 h-24 text-blue-100 opacity-50" />
        <h2 className="text-xl font-medium text-blue-900 mb-2 relative">AI Insights</h2>
        <p className="text-blue-700 text-sm max-w-prose leading-relaxed relative">
          Based on your recent activity, you are most productive in the mornings. 
          Consider scheduling your most difficult tasks before noon.
          {location && ` Also, you seem to be at {lat: ${location.lat.toFixed(2)}, lng: ${location.lng.toFixed(2)}} - perfect spot to review location-based reminders.`}
        </p>
      </section>

    </div>
  );
}
