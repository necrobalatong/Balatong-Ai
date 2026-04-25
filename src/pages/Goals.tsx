import { User } from 'firebase/auth';
import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, deleteDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/utils';
import { Trash2, Target, Check, Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';
import { useLocation } from '../hooks/useLocation';
import { generateGoalInsight } from '../lib/aiGoalInsight';

export function Goals({ user }: { user: User }) {
  const [goals, setGoals] = useState<any[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("wants");
  const [insight, setInsight] = useState<string | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const { location } = useLocation();

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'users', user.uid, 'tasks'),
      where('type', '==', 'goal')
    );
    
    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(change => ({ id: change.id, ...(change.data() as any) }));
      setGoals(data.sort((a,b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0)));
    }, error => handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/tasks`));

    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (goals.length > 0 && !insight && !loadingInsight) {
      loadInsight();
    }
  }, [goals]);

  const loadInsight = async () => {
     setLoadingInsight(true);
     try {
        const text = await generateGoalInsight(goals, location);
        setInsight(text);
     } catch(e) {
        setInsight("Focus on your goals step by step.");
     } finally {
        setLoadingInsight(false);
     }
  };

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      await addDoc(collection(db, 'users', user.uid, 'tasks'), {
        title: newTitle,
        type: 'goal',
        goalCategory: newCategory,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewTitle("");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/tasks`);
    }
  };

  const toggleStatus = async (taskId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await updateDoc(doc(db, 'users', user.uid, 'tasks', taskId), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
    }
  };

  const deleteGoal = async (taskId: string) => {
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'tasks', taskId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/tasks/${taskId}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pt-4 pb-20 animate-in fade-in duration-500">
      <header className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-purple-900">Life Goals</h1>
        <p className="text-purple-700/70 text-sm mt-1">Categorize your 'Wants' from your 'Needs'.</p>
      </header>

      {/* AI Insight Card */}
      <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-3xl p-6 shadow-sm border border-purple-100 relative overflow-hidden">
        <Sparkles className="absolute -top-4 -right-4 w-24 h-24 text-purple-200 opacity-40" />
        <h2 className="text-lg font-medium text-purple-900 mb-2 flex items-center gap-2 relative">
          <Target className="w-5 h-5 text-purple-600" /> Goal Check-in
        </h2>
        <div className="text-purple-800 text-sm relative z-10 leading-relaxed font-medium">
          {loadingInsight ? "Analyzing your progress..." : (insight || "Add some goals to get AI insights.")}
        </div>
      </div>

      <form onSubmit={addGoal} className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center gap-2">
        <input 
          type="text" 
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="I want to..."
          className="flex-1 bg-transparent px-4 py-3 outline-none text-gray-900 placeholder:text-gray-400"
        />
        <div className="flex px-2 md:px-0 gap-2 w-full md:w-auto">
          <select 
            value={newCategory} 
            onChange={(e) => setNewCategory(e.target.value)}
            className="flex-1 md:w-auto bg-gray-50 border border-gray-200 text-gray-700 rounded-xl px-4 py-3 text-sm font-medium outline-none"
          >
            <option value="wants">Wants</option>
            <option value="needs">Needs</option>
          </select>
          <button type="submit" className="flex-1 md:w-auto bg-purple-600 text-white px-6 py-3 rounded-xl text-sm font-medium hover:bg-purple-700 transition-colors">
            Add Goal
          </button>
        </div>
      </form>

      <div className="grid md:grid-cols-2 gap-6 mt-6">
        {/* Needs */}
        <div>
           <h3 className="text-lg font-semibold text-gray-800 mb-3 ml-2 flex items-center gap-2">Needs</h3>
           <div className="space-y-3">
             {goals.filter(g => g.goalCategory === 'needs').map(goal => (
                 <GoalItem key={goal.id} goal={goal} toggleStatus={toggleStatus} deleteGoal={deleteGoal} />
             ))}
           </div>
        </div>

        {/* Wants */}
        <div>
           <h3 className="text-lg font-semibold text-gray-800 mb-3 ml-2 flex items-center gap-2">Wants</h3>
           <div className="space-y-3">
             {goals.filter(g => g.goalCategory === 'wants').map(goal => (
                 <GoalItem key={goal.id} goal={goal} toggleStatus={toggleStatus} deleteGoal={deleteGoal} />
             ))}
           </div>
        </div>
      </div>
    </div>
  );
}

const GoalItem: React.FC<{ goal: any, toggleStatus: any, deleteGoal: any }> = ({ goal, toggleStatus, deleteGoal }) => {
  return (
    <div className={cn(
      "group bg-white p-4 rounded-2xl flex items-center justify-between shadow-[0_2px_8px_rgba(0,0,0,0.02)] border transition-all hover:border-gray-200",
      goal.status === 'completed' ? "border-gray-100 opacity-60 bg-gray-50" : "border-gray-100"
    )}>
      <div className="flex items-center space-x-4 flex-1 cursor-pointer" onClick={() => toggleStatus(goal.id, goal.status)}>
        <button 
          className={cn(
            "w-6 h-6 rounded-full flex items-center justify-center border flex-shrink-0 transition-colors",
            goal.status === 'completed' ? "bg-purple-500 border-purple-500 text-white" : "border-gray-300 text-transparent hover:border-gray-400"
          )}
        >
          <Check className="w-4 h-4" />
        </button>
        <span className={cn(
          "text-sm font-medium transition-all",
          goal.status === 'completed' ? "line-through text-gray-500" : "text-gray-800"
        )}>
          {goal.title}
        </span>
      </div>
      <button 
        onClick={(e) => { e.stopPropagation(); deleteGoal(goal.id); }}
        className="text-gray-400 hover:text-red-500 p-2 md:opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}
