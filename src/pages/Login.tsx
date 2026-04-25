import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '../firebase';
import { LogIn } from 'lucide-react';

export function Login() {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#f5f5f5] text-gray-900 p-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-[0_2px_8px_rgba(0,0,0,0.04)] text-center">
        <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-6">
          <LogIn className="w-8 h-8 text-blue-600" />
        </div>
        <h1 className="text-3xl font-light tracking-tight mb-2">Balatong Ai</h1>
        <p className="text-gray-500 mb-8 text-sm">Your intelligent personal manager.</p>
        
        <button 
          onClick={handleLogin}
          className="w-full bg-black text-white hover:bg-gray-800 transition-colors py-3 rounded-full font-medium"
        >
          Sign in with Google
        </button>
      </div>
    </div>
  );
}
