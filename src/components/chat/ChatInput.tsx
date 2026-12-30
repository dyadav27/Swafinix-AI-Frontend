import {suggestions} from "@/lib/planner";
import { useState } from "react";
import { Dictate } from "../Dictate";
import { Button } from "@/components/ui/button";
import { ArrowUp, Mic, PhoneOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatInputProps {
    onSendMessage: (message: string) => void;
    onMicClick: () => void;
    connecting: boolean;
    isSessionActive: boolean;
    voiceError: string | null;
    disabled?: boolean;
    placeholder?: string;
    context:string;
    visible:boolean;
    hasResults:boolean;
    resume:()=>void;
}

export const ChatInput = ({
    onSendMessage,context,visible,hasResults,resume,
    onMicClick,
    connecting, isSessionActive, voiceError,
    disabled = false,
    placeholder = "Ask anything..."
}: ChatInputProps) => {
    const [message, setMessage] = useState("");
    const configured = !!(import.meta.env.VITE_VAPI_PUBLIC_KEY && import.meta.env.VITE_VAPI_ASSISTANT_ID);
    const micActive = connecting || isSessionActive;
    const action = connecting ? "Cancel connection" : isSessionActive ? "End voice call" : "Start voice call with Vapi";
    disabled = disabled || micActive;

    const handleSend = () => {
        const trimmedMessage = message.trim();
        if (trimmedMessage && !disabled) {
            onSendMessage(trimmedMessage);
            setMessage("");
        }
    };

    const hasMessage = message.trim().length > 0;

    return (
        <div>
            <div className="max-w-4xl mx-auto">
                <div className="mb-2 flex flex-wrap justify-center items-center gap-1.5 text-xs" role="group" aria-label="Search suggestions">
                    <span className="font-semibold text-slate-700">{hasMessage ? "Add to request" : "Suggestions"}</span>
                    {suggestions(context,message,visible,hasResults).map(label=>
                        <button type="button" key={label} disabled={disabled}
                          className="border border-teal-300 bg-teal-50 hover:bg-teal-100 rounded-full text-teal-950 px-3 py-1.5 disabled:opacity-50"
                          onClick={()=>{
                            if(label==="Resume search") return resume();
                            if(hasMessage){
                              setMessage(message.trim()+" "+label);
                              document.getElementById("property-request")?.focus();
                              return;
                            }
                            onSendMessage(label);
                          }}>{label}</button>)}
                </div>
                <form onSubmit={e => { e.preventDefault(); handleSend(); }} className="flex flex-row gap-2 border-2 border-[#E5E7EB] bg-white rounded-full items-center px-4 py-2 shadow-sm">
                    <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        id="property-request" enterKeyHint="send" aria-label="Property request"
                        placeholder={placeholder}
                        disabled={disabled}
                        className="h-10 text-slate-950 bg-transparent p-2 border-none outline-none ring-0 shadow-none focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none flex-1 min-w-0"
                    />
                    <div className="flex justify-end gap-2">
                        <Button
                            className={cn(
                                "h-8 w-8 rounded-full",
                                micActive
                                    ? "bg-red-500 text-white hover:bg-red-600"
                                    : "text-muted-foreground bg-transparent hover:bg-[#ddd] hover:text-foreground"
                            )}
                            hidden={!configured}
                            style={configured ? undefined : {display:"none"}}
                            type="button" onClick={onMicClick}
                            aria-label={action}
                            title={action}
                            disabled={disabled && !micActive}
                        >
                            {micActive ? <PhoneOff /> : <Mic />}
                        </Button>
                        <Button
                            variant="ghost" aria-label="Send message"
                            size="icon"
                            className={cn(
                                "h-8 w-8",
                                hasMessage
                                    ? "bg-[#454545] rounded-full text-white hover:bg-[#252525] hover:text-white"
                                    : "text-[#252525] bg-[#ddd] rounded-full"
                            )}
                            disabled={!hasMessage || disabled}
                            type="submit"
                        >
                            <ArrowUp />
                        </Button>
                    </div>
                </form>
                <div role="status" className="text-xs text-muted-foreground mt-2 text-center">
                    {!configured ? <Dictate onText={setMessage}/> : connecting ? "Connecting... Tap the red button to cancel." : isSessionActive
                        ? "Voice call live - tap the red button to hang up."
                        : voiceError || "Tap the mic to talk to Vapi. Audio is sent to the voice service."}
                </div>
            </div>
        </div>
    );
};
