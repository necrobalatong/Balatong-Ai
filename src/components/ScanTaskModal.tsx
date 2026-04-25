import React, { useState, useRef } from 'react';
import { Camera, X, Loader2 } from 'lucide-react';
import { processTaskImage } from '../lib/ai';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/utils';
import { cn } from '../lib/utils';

export function ScanTaskModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Could not access camera");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const takePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setImage(dataUrl);
      stopCamera();
    }
  };

  const uploadAndProcess = async () => {
    if (!image || !auth.currentUser) return;
    setLoading(true);
    
    try {
      // Remove data:image/jpeg;base64,
      const base64Data = image.split(',')[1];
      const result = await processTaskImage(base64Data, "image/jpeg");
      
      const tasksRef = collection(db, 'users', auth.currentUser.uid, 'tasks');
      await addDoc(tasksRef, {
        title: result.title || "Scanned Task",
        description: result.description || "",
        type: result.type || "task",
        status: "pending",
        priority: "medium", // AI could deduce this, but we fallback
        aiSuggested: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      
      onClose();
    } catch (err) {
      console.error(err);
      alert("Failed to analyze image");
    } finally {
      setLoading(false);
      setImage(null);
    }
  };

  const handleClose = () => {
    stopCamera();
    setImage(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl relative">
        <button onClick={handleClose} className="absolute top-4 right-4 z-10 bg-white/50 backdrop-blur rounded-full p-2 hover:bg-white/80 transition-colors">
          <X className="w-5 h-5 text-gray-900" />
        </button>
        
        <div className="p-6">
          <h2 className="text-xl font-medium mb-4">Scan something</h2>
          
          <div className="bg-gray-100 rounded-2xl aspect-[3/4] overflow-hidden relative flex items-center justify-center">
            {image ? (
              <img src={image} alt="Captured" className="w-full h-full object-cover" />
            ) : stream ? (
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            ) : (
              <button onClick={startCamera} className="flex flex-col items-center text-gray-500 hover:text-gray-900">
                <Camera className="w-12 h-12 mb-2 opacity-50" />
                <span>Tap to start camera</span>
              </button>
            )}
          </div>

          <div className="mt-6 flex gap-3">
            {stream && !image && (
              <button 
                onClick={takePhoto}
                className="flex-1 bg-black text-white py-4 rounded-xl font-medium hover:bg-gray-800 transition-colors"
              >
                Take Photo
              </button>
            )}
            {image && (
              <>
                <button 
                  onClick={() => setImage(null)}
                  disabled={loading}
                  className="px-6 py-4 rounded-xl font-medium bg-gray-100 text-gray-900 hover:bg-gray-200 transition-colors"
                >
                  Retake
                </button>
                <button 
                  onClick={uploadAndProcess}
                  disabled={loading}
                  className="flex-1 flex justify-center items-center bg-blue-600 text-white px-6 py-4 rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Process with AI"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
