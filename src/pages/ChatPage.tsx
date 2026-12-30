import { API_BASE } from "@/lib/apiBase";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ChatSidebar } from "@/components/chat/ChatSidebar";
import { ChatMessages } from "@/components/chat/ChatMessages";
import { useShortlist } from "@/components/chat/Homes";
import { PropertySearch } from "@/components/chat/PropertySearch";
import { ChatInput } from "@/components/chat/ChatInput";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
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
    const [showSearch, setShowSearch] = useState(false);
    const [demoRequest, setDemoRequest] = useState("");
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

    // Load user and chats once
    useEffect(() => {
        const userData = localStorage.getItem("user");
        const token = localStorage.getItem("token");
        if (!userData || !token) {
            setTimeout(() => navigate("/login"), 0);
            return;
        }
        setUser(JSON.parse(userData));

        const savedChats = localStorage.getItem("chatSessions");
        if (savedChats) {
            const parsed = JSON.parse(savedChats);
            setChatSessions(
                parsed.map((chat: any) => ({
                    ...chat,
                    messages: chat.messages.map((msg: any) => ({
                        ...msg,
                        timestamp: new Date(msg.timestamp),
                    })),
                    lastUpdated: new Date(chat.lastUpdated),
                }))
            );
        }
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [currentChat, chatSessions]);

    const getCurrentChatSession = (): ChatSession | undefined => {
        return chatSessions.find((chat) => chat.id === currentChat);
    };

    const displayMessages = getCurrentChatSession()?.messages ?? [];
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
        setChatSessions((prev) => prev.filter((chat) => chat.id !== id));
        if (currentChat === id) {
            const firstChat = chatSessions.find((chat) => chat.id !== id);
            setCurrentChat(firstChat ? firstChat.id : null);
        }
    };


    // Send user message logic (keep your existing logic)
    const sendMessage = async (content: string) => {
        if (!content.trim()) return;

        if (import.meta.env.PROD && import.meta.env.VITE_TEXT_CHAT !== "true") {
            setDemoRequest(content.trim());
            setShowSearch(true);
            return;
        }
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
                className={`flex h-screen bg-center bg-fixed transition-all duration-500 ${currentChat ? "" : "bg-random-radial backdrop-blur-lg"
                    }`}
            >
                <ChatSidebar
                    chatSessions={chatSessions}
                    currentChat={currentChat}
                    onSelectChat={setCurrentChat}
                    onNewChat={() => {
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
                        localStorage.clear();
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

                    <div className="flex flex-col justify-center overflow-auto h-full bg-white/60">
                        <ChatMessages
                            messages={displayMessages}
                            isLoading={isLoading}
                            isTyping={isTyping}
                            ref={messagesEndRef}
                            userName={typeof user === "string" ? user : user.name}
                        />
                    </div>

                    <PropertySearch key={callPrefix + currentChat + demoRequest} visible={showSearch} ended={!!callPrefix && !connecting && !isSessionActive} list={shortlist}
                        text={voiceTurns.map(m=>m.content).join(" ") || (showSearch ? demoRequest : "")}
                        lastTurn={latest ? latest.id + "|" + latest.content : ""}
                        announce={announce} />
                    <AnimatePresence mode="wait">
                        {(getCurrentChatSession()?.messages.length ?? 0) === 0 ? (
                            <motion.div
                                key="empty"
                                initial={{ opacity: 1, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 20 }}
                                transition={{ duration: 0.3, ease: "easeInOut" }}
                                className={showSearch ? "flex flex-col" : "flex flex-col pb-[20rem]"}
                            >
                                <ChatInput
                                    {...voiceProps}
                                    onSendMessage={sendMessage}
                                    disabled={isLoading}
                                    placeholder="Try: Rent a 1 BHK in Powai under 50,000"
                                />
                            </motion.div>
                        ) : (
                            <motion.div
                                key="filled"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 20 }}
                                transition={{ duration: 0.3, ease: "easeInOut" }}
                            >
                                <ChatInput
                                    {...voiceProps}
                                    onSendMessage={sendMessage}
                                    disabled={isLoading}
                                    placeholder="Ask about real estate..."
                                />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};

export default ChatPage;
