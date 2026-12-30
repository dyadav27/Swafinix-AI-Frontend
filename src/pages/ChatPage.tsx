import {useDeviceAdvisor} from "@/hooks/useDeviceAdvisor";
import {explicitAction,modelPrompt,advise,type Travel} from "@/lib/advisor";
import type {Home} from "@/lib/property";
import type {Criteria} from "@/lib/match";
import {chatHistory,signOut} from "@/lib/history";
import { plan } from "@/lib/planner";
import { API_BASE } from "@/lib/apiBase";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ChatSidebar } from "@/components/chat/ChatSidebar";
import { ChatMessages } from "@/components/chat/ChatMessages";
import { useShortlist } from "@/components/chat/Homes";
import { PropertySearch } from "@/components/chat/PropertySearch";
import { ChatInput } from "@/components/chat/ChatInput";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Trash2, Pen, Archive } from "lucide-react";

import { useVapi } from "@/hooks/useVapi";


export interface Message {
    id: string;
    content: string;
    isUser: boolean;
    timestamp: Date;
    isVapi?: boolean;
}

export interface ChatSession {
    id: string;
    title: string;
    messages: Message[];
    lastUpdated: Date;
    archived?: boolean;
}

const ChatPage = () => {
    const travel=useRef<Travel>();
    const device=useDeviceAdvisor();
    const listingContext=useRef<{items:Home[],criteria:Criteria}>();
    const [showSearch, setShowSearch] = useState(false);
    const preview = import.meta.env.PROD && import.meta.env.VITE_TEXT_CHAT !== "true";
    const shortlist = useShortlist();
    const [callPrefix, setCallPrefix] = useState("");
    const voiceChat = useRef<string | null>(null);
    const navigate = useNavigate();
    const { toast } = useToast();
    const [user, setUser] = useState<any>(null);
    const [currentChat, setCurrentChat] = useState<string | null>(null);
    const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [isTyping, setIsTyping] = useState(false);

    // Vapi hook initialization
    const { startCall, endCall, announce, isSessionActive, isLoading: connecting, error: voiceError } = useVapi({
        publicKey: import.meta.env.VITE_VAPI_PUBLIC_KEY || "",
        assistantId: import.meta.env.VITE_VAPI_ASSISTANT_ID || "",
        baseUrl: import.meta.env.VITE_VAPI_BASE_URL,
    });

    const historyStore = useRef<ReturnType<typeof chatHistory> | null>(null);
    const [storageError, setStorageError] = useState(false);
    // Load user and chats once
    useEffect(() => {
        const userData = localStorage.getItem("user");
        const token = localStorage.getItem("token");
        if (!userData || !token) {
            setTimeout(() => navigate("/login"), 0);
            return;
        }
        const account = JSON.parse(userData);
        setUser(account);
        try {
            const store = chatHistory(localStorage, account.id);
            const saved = store.read();
            historyStore.current = store;
            setChatSessions(saved.sessions);
            setCurrentChat(saved.current);
        } catch { setStorageError(true); }
        const onAccountChange = (event:StorageEvent) => {
            if (event.key === "user" || event.key === "token" || event.key === null)
                window.location.reload();
        };
        window.addEventListener("storage",onAccountChange);
        return () => window.removeEventListener("storage",onAccountChange);
    }, []);

    useEffect(() => {
        if (!user || !historyStore.current) return;
        try {
            historyStore.current.write(chatSessions,currentChat);
            setStorageError(false);
        } catch { setStorageError(true); }
    }, [user,chatSessions,currentChat]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [currentChat, chatSessions]);

    const getCurrentChatSession = (): ChatSession | undefined => {
        return chatSessions.find((chat) => chat.id === currentChat);
    };

    const displayMessages = getCurrentChatSession()?.messages ?? [];
    const requests = displayMessages.filter(m => m.isUser).map(m => m.content);
    const currentPlan=plan(requests);
    const demoRequest = preview ? currentPlan.text : "";
    useEffect(() => {
        if (voiceChat.current !== currentChat && (connecting || isSessionActive)) endCall();
    }, [currentChat, connecting, isSessionActive, endCall]);

    const onRenameChat = (id: string) => {
        const newTitle = prompt("Enter a new name for this chat:");
        if (!newTitle) return;
        setChatSessions((prev) =>
            prev.map((chat) => (chat.id === id ? { ...chat, title: newTitle } : chat))
        );
    };

    const onArchiveChat = (id: string) => {
        setChatSessions((prev) =>
            prev.map((chat) => (chat.id === id ? { ...chat, archived: true } : chat))
        );
        if (currentChat === id) {
            const unarchived = chatSessions.find((chat) => !chat.archived);
            setCurrentChat(unarchived ? unarchived.id : null);
        }
    };

    const onDeleteChat = (id: string) => {
        if (currentChat===id) setShowSearch(false);
        setChatSessions((prev) => prev.filter((chat) => chat.id !== id));
        if (currentChat === id) {
            const firstChat = chatSessions.find((chat) => chat.id !== id);
            setCurrentChat(firstChat ? firstChat.id : null);
        }
    };


    // Send user message logic (keep your existing logic)
    const sendMessage = async (content: string) => {
        if (!content.trim()) return;

        setIsLoading(true);

        let chatId = currentChat;
        let newChatCreated = false;

        // If no chat is selected, create a new chat session
        if (!chatId) {
            const dateStr = new Date().toLocaleDateString("en-GB").split("/").join("-");
            const sameDateChats = chatSessions.filter(chat => chat.title.startsWith(dateStr));
            const newChat = {
                id: Date.now().toString(),
                title: `${dateStr} conversation ${sameDateChats.length + 1}`,
                messages: [],
                lastUpdated: new Date(),
            };
            setChatSessions(prev => [newChat, ...prev]);
            setCurrentChat(newChat.id);
            chatId = newChat.id;
            newChatCreated = true;
        }

        const newUserMessage: Message = {
            id: Date.now().toString(),
            content,
            isUser: true,
            timestamp: new Date(),
        };

        // Update chat sessions with the new user message
        let updatedSessions = chatSessions.map(chat => {
            if (chat.id === chatId) {
                return {
                    ...chat,
                    messages: [...chat.messages, newUserMessage],
                    lastUpdated: new Date(),
                };
            }
            return chat;
        });

        // If chat was just created and isn't yet in chatSessions (unlikely due to setState async), add it manually
        if (newChatCreated && !chatSessions.find(chat => chat.id === chatId)) {
            updatedSessions = [
                {
                    id: chatId,
                    title: (() => {
                        const dateStr = new Date().toLocaleDateString("en-GB").split("/").join("-");
                        const sameDateChats = chatSessions.filter(chat =>
                            chat.title.startsWith(dateStr)
                        );
                        return `${dateStr} conversation ${sameDateChats.length + 1}`;
                    })(),
                    messages: [newUserMessage],
                    lastUpdated: new Date(),
                },
                ...updatedSessions,
            ];
        }

        if (preview) {
            const result = plan([...requests, content]);
            const reply = {id: crypto.randomUUID(), content: result.reply, isUser:false, timestamp:new Date()};
            const known=listingContext.current;
            const sameSearch=result.text===demoRequest && showSearch;
            const homes=sameSearch ? known?.items || [] : [];
            const followUp=/\b(compare|which|why|recommend|best|safer|risk|flags?|cheapest|better|worth|advise|suggest|should|choose|explain|tradeoff)\b/i.test(content);
            const quoted=/^compare\s+(?:rs\.?\s*)?[\d,]{4,}/i.test(content);
            const direct=explicitAction(content);
            if(direct && !homes.length && sameSearch) reply.content="I need priced listings for this analysis. Wait for the search to finish or adjust your filters.";
            if ((followUp || direct) && !quoted && homes.length)
                reply.content=advise(direct||"match",content,homes,known?.criteria,travel.current);
            const useModel=device.state==="ready" && !quoted && !direct;
            if(useModel && !homes.length && result.text && !sameSearch)
                reply.content+=" Once results appear, ask me which home to choose.";
            setChatSessions(updatedSessions.map(chat => chat.id === chatId
                ? {...chat, title:newChatCreated ? content.slice(0,55) : chat.title, messages:[...chat.messages, reply]} : chat));
            setShowSearch(!!result.text);
            if (useModel && homes.length) {
                setIsTyping(true);
                const commute=travel.current;
                const action=await device.ask(modelPrompt(content));
                const answer=advise(action,content,homes,known?.criteria,commute);
                if(answer) {
                    setChatSessions(prev=>prev.map(chat=>chat.id!==chatId ? chat : {
                        ...chat,messages:chat.messages.map(m=>m.id===reply.id ? {...m,
                        content:"On-device AI selected the analysis. Figures from displayed ads and your inputs.\n\n"+answer} : m)
                    }));
                }
                setIsTyping(false);
            }
            setIsLoading(false);
            return;
        }
        setChatSessions(updatedSessions);
        setIsTyping(true);

        try {
            const token = localStorage.getItem("token");
            if (!token) throw new Error("No authentication token found");

            const res = await fetch(API_BASE + "/api/chat/message", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                },
                body: JSON.stringify({
                    message: content,
                    userId: typeof user === "string" ? JSON.parse(user).id : user.id,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Failed to get response");
            }

            const newAIMessage: Message = {
                id: (Date.now() + 1).toString(),
                content: data.data.response || "Sorry, something went wrong.",
                isUser: false,
                timestamp: new Date(),
            };

            // Add AI response message to chat session
            const finalSessions = updatedSessions.map(chat => {
                if (chat.id === chatId) {
                    return {
                        ...chat,
                        messages: [...chat.messages, newAIMessage],
                        lastUpdated: new Date(),
                    };
                }
                return chat;
            });

            // Update title if chat was newly created or if it's the first message
            if (
                (newChatCreated || updatedSessions.find(chat => chat.id === chatId)?.messages.length === 1) &&
                content.trim()
            ) {
                const newTitle = content.length > 30 ? content.slice(0, 27) + "..." : content;
                setChatSessions(prev =>
                    prev.map(chat => (chat.id === chatId ? { ...chat, title: newTitle } : chat))
                );
            }

            setChatSessions(finalSessions);
        } catch (err: any) {
            toast({
                title: "Error",
                description: err.message || "Failed to contact AI backend",
            });
        } finally {
            setIsTyping(false);
            setIsLoading(false);
        }
    };


    const handleMicClick = () => {
        if (isSessionActive || connecting) return endCall();
        const prefix = 'voice-' + Date.now() + '-';
        setCallPrefix(prefix);
        const id = currentChat ?? prefix + 'chat';
        voiceChat.current = currentChat;
        void startCall(turns => {
            if (voiceChat.current === null) {
                voiceChat.current = id;
                setChatSessions(prev => [{ id, title: 'Voice conversation', messages: [], lastUpdated: new Date() }, ...prev]);
                setCurrentChat(id);
            }
            const now = new Date();
            const messages = turns.map((turn, index) => ({
                id: prefix + index, content: turn.content, isUser: turn.role === 'user',
                timestamp: now, isVapi: true,
            }));
            setChatSessions(prev => prev.map(chat => chat.id === id ? {
                ...chat, lastUpdated: now,
                messages: [...chat.messages.filter(m => !m.id.startsWith(prefix)), ...messages],
            } : chat));
        });
    };

    const voiceTurns = displayMessages.filter(m => callPrefix && m.id.startsWith(callPrefix) && m.isUser);
    const latest = voiceTurns[voiceTurns.length - 1];
    const voiceProps = { onMicClick: handleMicClick, isSessionActive, connecting, voiceError };

    if (!user) return null;

    return (
        <div>
            <div
                className={`flex h-dvh bg-center bg-fixed transition-all duration-500 ${currentChat ? "" : "bg-random-radial backdrop-blur-lg"
                    }`}
            >
                <ChatSidebar
                    chatSessions={chatSessions}
                    currentChat={currentChat}
                    onSelectChat={id=>{setShowSearch(false);setCurrentChat(id);}}
                    onNewChat={() => {
                        setShowSearch(false);
                        const newChat = {
                            id: Date.now().toString(),
                            title:
                                new Date().toLocaleDateString("en-GB").split("/").join("-") +
                                " conversation",
                            messages: [],
                            lastUpdated: new Date(),
                        };
                        setChatSessions((prev) => [newChat, ...prev]);
                        setCurrentChat(newChat.id);
                    }}
                    onDeleteChat={onDeleteChat}
                    onRenameChat={(id) => {
                        const newTitle = prompt("Enter a new name for this chat:");
                        if (!newTitle) return;
                        setChatSessions((prev) =>
                            prev.map((chat) =>
                                chat.id === id ? { ...chat, title: newTitle } : chat
                            )
                        );
                    }}
                    onArchiveChat={(id) => {
                        setChatSessions((prev) =>
                            prev.map((chat) =>
                                chat.id === id ? { ...chat, archived: true } : chat
                            )
                        );
                        if (currentChat === id) {
                            const unarchived = chatSessions.find((chat) => !chat.archived);
                            setCurrentChat(unarchived ? unarchived.id : null);
                        }
                    }}
                    user={user}
                    onLogout={() => {
                        signOut(localStorage);
                        navigate("/");
                    }}
                />

                <div className="flex-1 flex flex-col overflow-hidden">
                    <div
                        className={`bg-background border-e border-[#F2F2F2] px-6 py-2 flex justify-between items-center ${currentChat ? "" : "bg-background/60 border-[#F2F2F2] backdrop-blur-[2px]/10"
                            }`}
                    >
                        <ThemeToggle />
                        <button className="rounded-full border px-3 py-1 text-sm" aria-pressed={showSearch} onClick={()=>setShowSearch(!showSearch)}>{showSearch ? "Hide filters" : "Find homes"}</button>
                        <button className="rounded-full border px-4 py-1 text-sm" onClick={()=>shortlist.open("saved")}>Saved homes · {shortlist.saved.length}</button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    size="sm"
                                    className="h-8 w-8 p-0 bg-transparent text-[#000] hover:bg-[#ddd] rounded-full"
                                    onClick={(e) => e.stopPropagation()}
                                    disabled={!currentChat} // disable if no chat selected
                                >
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                align="start"
                                side="bottom"
                                sideOffset={0}
                                className="rounded-2xl shadow-sm p-2"
                            >
                                <DropdownMenuItem
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (currentChat) {
                                            onRenameChat(currentChat);
                                        }
                                    }}
                                    className="rounded-lg"
                                >
                                    <Pen className="h-4 w-4 mr-2" />
                                    Rename
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (currentChat) {
                                            onArchiveChat(currentChat);
                                        }
                                    }}
                                    className="rounded-lg"
                                >
                                    <Archive className="h-4 w-4 mr-2" />
                                    Archive
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (currentChat) {
                                            onDeleteChat(currentChat);
                                        }
                                    }}
                                    className="rounded-lg text-destructive focus:text-destructive"
                                >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                    <div className="flex flex-col min-h-0 flex-1 overflow-hidden bg-white/60">
                        <ChatMessages
                            messages={displayMessages}
                            isLoading={isLoading}
                            isTyping={isTyping}
                            ref={messagesEndRef}
                            userName={typeof user === "string" ? user : user.name}
                        />
                    </div>

                    <PropertySearch onTravel={info=>{travel.current=info;}} destination={currentPlan.destination} report={(items,criteria)=>{listingContext.current={items,criteria};}} key={callPrefix + currentChat + demoRequest} visible={showSearch} ended={!!callPrefix && !connecting && !isSessionActive} list={shortlist}
                        text={voiceTurns.map(m=>m.content).join(" ") || (showSearch ? demoRequest : "")}
                        lastTurn={latest ? latest.id + "|" + latest.content : ""}
                        announce={announce} />
                    <div className="shrink-0 px-3 py-3">
                        {preview && showSearch && demoRequest && <div className="flex gap-2 justify-center flex-wrap mb-2 text-xs">
                          {["Lowest price","Commute","Risks","Localities","Best match"].map(label=>
                            <button key={label} className="rounded-full border bg-white px-2 py-1 text-teal-900 hover:bg-teal-50" disabled={isLoading || connecting || isSessionActive}
                              onClick={()=>sendMessage(label)}>{label}</button>)}
                        </div>}
                        {storageError && <p role="alert" className="text-center text-sm text-red-800">Chat history unavailable. Check your browser storage.</p>}
                        {preview && <p className="text-center text-xs text-slate-600 mb-2">Chats stay in this browser after sign-out. Type reset to clear search filters.</p>}
                        <div className="text-xs text-center mb-2 text-teal-900">
                            {device.state==="ready" || device.state.startsWith("Loading") ?
                              <button className="underline" onClick={()=>device.stop()}>{device.state==="ready"?"On-device AI on · Turn off":device.state+" · Cancel"}</button> :
                              <button className="underline" onClick={device.enable}>{device.state==="failed"?"AI unavailable. Retry · ":""}{device.installed?"Enable built-in AI":"Enable local AI · ~520 MB model from Hugging Face"}</button>}
                        </div>
                        <ChatInput {...voiceProps} onSendMessage={sendMessage} disabled={isLoading}
                            placeholder="Try: Rent a 1 BHK in Powai under 50,000" />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatPage;
