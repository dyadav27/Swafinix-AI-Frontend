import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
    SquarePen,
    MoreHorizontal,
    Trash2,
    User,
    LogOut,
    Menu,
    X,
    Pen,
    PanelLeftDashed,
    Archive


} from "lucide-react";
import { ChatSession } from "@/pages/ChatPage";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom"

interface ChatSidebarProps {
    chatSessions: ChatSession[];
    currentChat: string | null;
    onSelectChat: (chatId: string) => void;
    onNewChat: () => void;
    onDeleteChat: (chatId: string) => void;
    onRenameChat: (chatId: string) => void;
    onArchiveChat: (chatId: string) => void;
    user: any;
    onLogout: () => void;
}

export const ChatSidebar = ({
    chatSessions,
    currentChat,
    onSelectChat,
    onNewChat,
    onDeleteChat,
    user,
    onLogout,
    onRenameChat,
    onArchiveChat
}: ChatSidebarProps) => {

    const [isOpen, setIsOpen] = useState(false);
    const navigate = useNavigate()

    const formatDate = (date: Date) => {
        const now = new Date();
        const diffInHours = Math.abs(now.getTime() - date.getTime()) / (1000 * 60 * 60);

        if (diffInHours < 24) {
            return "Today";
        } else if (diffInHours < 48) {
            return "Yesterday";
        } else if (diffInHours < 168) {
            return `${Math.floor(diffInHours / 24)} days ago`;
        } else {
            return date.toLocaleDateString();
        }
    };

    const SidebarContent = () => (
        <>
            {/* Header */}
            <div className="p-1 px-3 flex flex-row justify-between ">
                <Button
                    onClick={() => navigate("/")}
                    className=" h-12 bg-chat-hover hover:bg-chat-active"
                    variant="ghost"
                >
                    <span className="font-bold text-2xl">Swafinix</span>
                </Button>
                <Button
                    // onClick={onHide}
                    className=" h-12 bg-chat-hover hover:bg-chat-active"
                    variant="ghost"
                >
                    <PanelLeftDashed />
                </Button>
            </div>
            <div className={`border-b border-chat-border ${currentChat ? "" : "border-[#ccc]"}`}>
                <Button
                    onClick={onNewChat}
                    className="w-full justify-start gap-2 h-12 bg-chat-hover hover:bg-chat-active font-normal"
                    variant="ghost"
                >
                    <SquarePen className="h-10 w-10" />
                    New chat
                </Button>
            </div>

            {/* Chat History */}

            <ScrollArea className="flex-1  scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-200">

                <h2 className="px-6 pt-2 text-[#CACACA]">Chats</h2>
                <div className=" p-2">
                    {chatSessions.map((chat) => (
                        <div
                            key={chat.id}
                            className={cn(
                                "group relative flex items-center rounded-xl px-3 py-1 text-sm cursor-pointer transition-colors",
                                currentChat === chat.id
                                    ? "bg-[#EAEAEA] "
                                    : "hover:bg-[#EFEFEF]"
                            )}
                            onClick={() => onSelectChat(chat.id)}
                        >
                            <div className="flex-1 min-w-0">
                                <div className="truncate font-small">
                                    {chat.title}
                                </div>
                                {/* <div className="text-xs text-muted-foreground">
                                    {formatDate(chat.lastUpdated)}
                                </div> */}
                            </div>

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 w-8 p-0 opacity-0 boder-0 group-hover:opacity-100 rounded-full "
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" side="bottom" sideOffset={0}
                                    className="rounded-2xl shadow-sm p-2">
                                    <DropdownMenuItem
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onRenameChat(chat.id);
                                        }}
                                        className="rounded-lg"
                                    >
                                        <Pen className="h-4 w-4 mr-2" />
                                        Rename
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onArchiveChat(chat.id);
                                        }}
                                        className="rounded-lg"
                                    >
                                        <Archive className="h-4 w-4 mr-2" />
                                        Archive
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onDeleteChat(chat.id);
                                        }}
                                        className="rounded-lg text-destructive focus:text-destructive"
                                    >
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Delete
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>

                        </div>
                    ))}

                    {chatSessions.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground">
                            {/* <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" /> */}
                            <p className="text-sm">No conversations yet</p>
                            <p className="text-xs">Start a new chat to begin</p>
                        </div>
                    )}
                </div>
            </ScrollArea>

            <Separator />

            {/* User Menu */}
            <div className="py-2 px-2">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            className="w-full justify-start gap-3 h-8 p-6 pl-2 hover:bg-[#EFEFEF]"
                        >
                            <div className="h-6 w-6 rounded-full bg-primary text-[#F2F2F2] flex items-center justify-center text-[.8rem] font-medium">
                                {user?.name?.charAt(0).toUpperCase() || "U"}
                            </div>
                            <div className="flex-1 text-left">
                                <div className="text-sm font-medium truncate">
                                    {user?.name || "User"}
                                </div>
                                <div className="text-xs text-muted-foreground truncate">
                                    {user?.email}
                                </div>
                            </div>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-56">
                        <DropdownMenuItem>
                            <User className="h-4 w-4 mr-2" />
                            Profile
                        </DropdownMenuItem>
                        <Separator />
                        <DropdownMenuItem onClick={onLogout} className="text-destructive focus:text-destructive">
                            <LogOut className="h-4 w-4 mr-2" />
                            Log out
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </>
    );

    return (
        <>
            {/* Mobile menu button */}
            <Button
                variant="ghost"
                size="sm"
                className="md:hidden fixed top-4 left-4 z-50 h-10 w-10 p-0"
                onClick={() => setIsOpen(!isOpen)}
            >
                {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            {/* Mobile overlay */}
            {isOpen && (
                <div
                    className="md:hidden fixed inset-0 bg-black/50 z-40"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Sidebar */}
            <div className={cn(
                "bg-[#F9F9F9] border-e border-[#F2F2F2] flex flex-col h-full transition-transform duration-200 ease-in-out z-40",
                "md:relative md:translate-x-0 md:w-70",
                "fixed inset-y-0 left-0 w-[17%]",
                isOpen ? "translate-x-0" : "-translate-x-full",
                currentChat ? "" : "bg-background/50 backdrop-blur-[2px]/10 border-[#F2F2F2]"
            )}>
                <SidebarContent />
            </div >
        </>
    );
};