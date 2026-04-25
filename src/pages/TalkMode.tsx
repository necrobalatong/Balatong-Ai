import { User } from 'firebase/auth';
import { useEffect, useState, useRef } from 'react';
import { Mic, MicOff, Settings, Volume2, MessageSquareText } from 'lucide-react';
import { cn } from '../lib/utils';
import { processVoiceCommand } from '../lib/aiAssistant';

export function TalkMode({ user }: { user: User }) {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [response, setResponse] = useState("");
  
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check if SpeechRecognition is supported
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      
      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        
        if (finalTranscript) {
          setTranscript(finalTranscript);
          handleVoiceCommand(finalTranscript);
        } else {
          setTranscript(interimTranscript);
        }
      };
      
      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
        if (event.error !== 'no-speech') {
            setResponse("I couldn't quite hear that. Please try again.");
        }
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    } else {
        setResponse("Speech recognition is not supported in this browser.");
    }
  }, [user]);

  const speak = (text: string) => {
      // Very basic built-in TTS
      // Alternatively we could use gemini-3.1-flash-tts-preview via ai.ts
      if ('speechSynthesis' in window) {
          // Cancel previous utterances
           window.speechSynthesis.cancel();
           const msg = new SpeechSynthesisUtterance(text);
           msg.volume = 1;
           msg.rate = 1;
           msg.pitch = 1;
           // optionally find a good voice
           window.speechSynthesis.speak(msg);
      }
  };

  const handleVoiceCommand = async (text: string) => {
      setIsProcessing(true);
      setIsListening(false);
      try {
           const reply = await processVoiceCommand(text, user.uid);
           setResponse(reply);
           speak(reply);
      } catch (err) {
           console.error(err);
           const errorMsg = "Sorry, I ran into an issue handling that.";
           setResponse(errorMsg);
           speak(errorMsg);
      } finally {
          setIsProcessing(false);
      }
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      window.speechSynthesis.cancel(); // stop current audio
      setTranscript("");
      setResponse("");
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] w-full max-w-lg mx-auto py-10 animate-in zoom-in-95 duration-500 ease-out">
        <div className="text-center mb-12">
            <h1 className="text-4xl font-semibold tracking-tight text-gray-900 mb-2">Talk Mode</h1>
            <p className="text-gray-500 text-sm">Perfect for when you're driving or walking.</p>
        </div>

        <div className="flex-1 flex flex-col justify-center items-center w-full">
            <div className="min-h-32 w-full flex items-end justify-center mb-12">
                {transcript && !response && (
                    <div className="bg-gray-100 px-6 py-4 rounded-2xl max-w-sm text-center">
                        <p className="text-lg text-gray-800">"{transcript}"</p>
                    </div>
                )}
                {response && (
                     <div className="bg-blue-50 px-6 py-4 rounded-3xl max-w-sm text-center border border-blue-100 flex flex-col items-center shadow-lg">
                        <MessageSquareText className="w-6 h-6 text-blue-500 mb-2" />
                        <p className="text-lg text-blue-900 font-medium">{response}</p>
                     </div>
                )}
                {!transcript && !response && (
                     <p className="text-gray-400 text-lg">Tap to speak...</p>
                )}
            </div>

            <button
                onClick={toggleListening}
                disabled={isProcessing}
                className={cn(
                    "relative group w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl",
                    isListening ? "bg-red-500 text-white shadow-red-500/40" 
                    : isProcessing ? "bg-blue-500 text-white animate-pulse" 
                    : "bg-black text-white hover:bg-gray-800 hover:scale-105 shadow-gray-900/20"
                )}
            >
                {isListening && (
                    <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-20"></div>
                )}
                {isListening ? (
                    <MicOff className="w-12 h-12 relative z-10" />
                ) : isProcessing ? (
                    <Volume2 className="w-12 h-12 relative z-10 animate-bounce" />
                ) : (
                    <Mic className="w-12 h-12 relative z-10" />
                )}
            </button>
            <p className="mt-8 text-gray-400 font-medium tracking-wide uppercase text-sm">
                 {isListening ? "Listening..." : isProcessing ? "Thinking..." : "Ready"}
            </p>
        </div>
    </div>
  );
}
