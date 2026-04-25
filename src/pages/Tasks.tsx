import { User } from 'firebase/auth';
import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, deleteDoc, addDoc, serverTimestamp, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/utils';
import { Trash2, AlertCircle, Sparkles, Check, Clock, CheckCircle } from 'lucide-react';
import { suggestPriorities } from '../lib/ai';
import { cn } from '../lib/utils';

export function Tasks({ user }: { user: User }) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [isPrioritizing, setIsPrioritizing] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'users', user.uid, 'tasks'),
      where('type', 'in', ['task', 'habit', 'goal'])
    );
    
    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(change => ({ id: change.id, ...(change.data() as any) }));
      setTasks(data.sort((a: any,b: any) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0)));
    }, error => handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/tasks`));

    return () => unsub();
  }, [user]);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    try {
      await addDoc(collection(db, 'users', user.uid, 'tasks'), {
        title: newTaskTitle,
        type: 'task',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewTaskTitle("");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/tasks`);
    }
  };

  const toggleTaskStatus = async (taskId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await updateDoc(doc(db, 'users', user.uid, 'tasks', taskId), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });

      if (newStatus === 'completed') {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
           const userData = userSnap.data();
           let newXp = (userData.xp || 0) + 10;
           let newLevel = userData.level || 1;
           if (newXp >= newLevel * 50) {
             newLevel++;
           }
           await updateDoc(userRef, { xp: newXp, level: newLevel, updatedAt: serverTimestamp() });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
    }
  };

  const deleteTask = async (taskId: string) => {
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'tasks', taskId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/tasks/${taskId}`);
    }
  };

  const autoPrioritize = async () => {
    const pendingTasks = tasks.filter(t => t.status === 'pending');
    if (pendingTasks.length === 0) return;
    
    setIsPrioritizing(true);
    try {
      const suggestions = await suggestPriorities(pendingTasks.map(t => ({ taskId: t.id, title: t.title })));
      // Update tasks in firestore
      for (const suggestion of suggestions) {
        if (suggestion.taskId && suggestion.priority) {
           await updateDoc(doc(db, 'users', user.uid, 'tasks', suggestion.taskId), {
             priority: suggestion.priority,
             aiSuggested: true,
             updatedAt: serverTimestamp()
           });
        }
      }
    } catch (error: any) {
      console.error(error);
      alert("Failed to auto prioritize");
    } finally {
      setIsPrioritizing(false);
    }
  };

  const priorityColors: Record<string, string> = {
    high: "bg-red-50 text-red-700 border-red-200",
    medium: "bg-orange-50 text-orange-700 border-orange-200",
    low: "bg-blue-50 text-blue-700 border-blue-200"
  };

  return (
    <div className="max-w-3xl flex flex-col space-y-6 mx-auto pb-20 animate-in slide-in-from-bottom-4 duration-500 ease-out">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
          <p className="text-gray-500 text-sm mt-1">Manage and prioritize your daily goals.</p>
        </div>
        
        <button 
          onClick={autoPrioritize}
          disabled={isPrioritizing || tasks.filter(t => t.status === 'pending').length === 0}
          className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4" />
          <span>{isPrioritizing ? "Prioritizing..." : "AI Prioritize"}</span>
        </button>
      </div>

      <form onSubmit={addTask} className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 flex items-center">
        <input 
          type="text" 
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          placeholder="I need to..."
          className="flex-1 bg-transparent px-4 py-3 outline-none text-gray-900 placeholder:text-gray-400"
        />
        <button type="submit" className="bg-black text-white px-6 py-3 rounded-xl text-sm font-medium hover:bg-gray-800 transition-colors">
          Add Task
        </button>
      </form>

      <div className="space-y-3 mt-8">
        {tasks.map(task => (
           <div 
            key={task.id} 
            className={cn(
              "group bg-white p-4 rounded-2xl flex items-center justify-between shadow-[0_2px_8px_rgba(0,0,0,0.02)] border border-transparent transition-all hover:border-gray-100",
              task.status === 'completed' && "opacity-60 bg-gray-50"
            )}
           >
              <div className="flex items-center space-x-4 flex-1">
                <button 
                  onClick={() => toggleTaskStatus(task.id, task.status)}
                  className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center border flex-shrink-0 transition-colors",
                    task.status === 'completed' ? "bg-green-500 border-green-500 text-white" : "border-gray-300 text-transparent hover:border-gray-400"
                  )}
                >
                  <Check className="w-4 h-4" />
                </button>
                <div className="flex-1">
                  <span className={cn(
                    "text-sm font-medium",
                    task.status === 'completed' && "line-through text-gray-500"
                  )}>
                    {task.title}
                  </span>
                  {task.priority && (
                    <span className={cn("ml-3 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border", priorityColors[task.priority] || "bg-gray-100")}>
                      {task.priority}
                    </span>
                  )}
                  {task.aiSuggested && (
                     <span className="ml-2 inline-flex items-center text-[10px] text-indigo-500">
                       <Sparkles className="w-3 h-3 mr-0.5" /> AI
                     </span>
                  )}
                </div>
              </div>
              <button 
                onClick={() => deleteTask(task.id)}
                className="text-gray-400 hover:text-red-500 p-2 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 className="w-4 h-4" />
              </button>
           </div>
        ))}
        {tasks.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <CheckCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>You're all caught up!</p>
          </div>
        )}
      </div>
    </div>
  );
}
