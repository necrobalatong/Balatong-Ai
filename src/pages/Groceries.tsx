import { User } from 'firebase/auth';
import React, { useEffect, useState, useRef } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, deleteDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/utils';
import { Trash2, Mic, Check, MicOff, ShoppingCart } from 'lucide-react';
import { cn } from '../lib/utils';

export function Groceries({ user }: { user: User }) {
  const [groceries, setGroceries] = useState<any[]>([]);
  const [newItem, setNewItem] = useState("");
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'users', user.uid, 'tasks'),
      where('type', '==', 'grocery')
    );
    
    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(change => ({ id: change.id, ...(change.data() as any) }));
      setGroceries(data.sort((a: any, b: any) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0)));
    }, error => handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/tasks`));

    return () => unsub();
  }, [user]);

  useEffect(() => {
    // Check if SpeechRecognition is supported
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      
      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
            
            // Add grocery
            const item = event.results[i][0].transcript.trim();
            if (item) {
              addGroceryItem(item);
            }
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        setNewItem(interimTranscript);
      };
      
      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [user]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      setNewItem("");
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const addGroceryItem = async (title: string) => {
    if (!title.trim()) return;
    try {
      await addDoc(collection(db, 'users', user.uid, 'tasks'), {
        title: title,
        type: 'grocery',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/tasks`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addGroceryItem(newItem);
    setNewItem("");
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

  const deleteItem = async (taskId: string) => {
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'tasks', taskId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/tasks/${taskId}`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pt-4">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-light tracking-tight text-emerald-900 mb-2">Groceries</h1>
        <p className="text-emerald-700/70 text-sm">Offline sync enabled. Just dictate what you need.</p>
      </div>

      <div className="flex gap-2 mb-8">
        <form onSubmit={handleSubmit} className="flex-1 bg-white p-2 rounded-full shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-emerald-50 flex items-center pl-6">
          <input 
            type="text" 
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder={isListening ? "Listening..." : "Need milk, eggs..."}
            className="flex-1 bg-transparent py-3 outline-none text-gray-900 placeholder:text-gray-400 font-medium"
          />
          <button type="submit" className="bg-emerald-600 text-white px-6 py-3 rounded-full text-sm font-medium hover:bg-emerald-700 transition-colors">
            Add
          </button>
        </form>
        <button 
          onClick={toggleListening}
          className={cn(
            "w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 transition-all shadow-md",
            isListening ? "bg-red-500 text-white animate-pulse shadow-red-500/30" : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
          )}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
      </div>

      <div className="bg-white rounded-3xl p-2 shadow-sm border border-gray-50 flex flex-col min-h-[300px]">
        {groceries.map(item => (
           <div 
            key={item.id} 
            className="group flex justify-between items-center px-4 py-3 border-b border-gray-50 last:border-0"
           >
              <div 
                className="flex items-center space-x-4 flex-1 cursor-pointer"
                onClick={() => toggleStatus(item.id, item.status)}
              >
                <div className={cn(
                    "w-5 h-5 rounded flex items-center justify-center border transition-all",
                    item.status === 'completed' ? "bg-emerald-500 border-emerald-500 text-white" : "border-gray-300 text-transparent bg-gray-50"
                  )}>
                    <Check className="w-3 h-3" />
                </div>
                <span className={cn(
                  "font-medium transition-all text-sm",
                  item.status === 'completed' ? "line-through text-gray-400" : "text-gray-700"
                )}>
                  {item.title}
                </span>
              </div>
              
              <button 
                onClick={() => deleteItem(item.id)}
                className="text-gray-300 hover:text-red-500 p-2 lg:opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 className="w-4 h-4" />
              </button>
           </div>
        ))}
        {groceries.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 opacity-60 pointer-events-none">
            <ShoppingCart className="w-12 h-12 mb-4 drop-shadow-sm" />
            <p>Your basket is empty</p>
          </div>
        )}
      </div>
    </div>
  );
}


