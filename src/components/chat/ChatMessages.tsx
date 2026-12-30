import React, { forwardRef, useEffect } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area'; // adapt import as per your project
import { cn } from '@/lib/utils'; // adapt import as per your project
import { Button } from '@/components/ui/button'; // adapt import as per your project
import ChatResponse from './ChatResponse';
import ReactMarkdown from "react-markdown";

export interface Message {
    id: string;
    content: string;
    isUser: boolean;
}

interface ChatMessagesProps {
    messages: Message[];
    isLoading: boolean;
    isTyping: boolean;
    userName: string;
}
export const ChatMessages = forwardRef<HTMLDivElement, ChatMessagesProps>(
    ({ messages, isLoading, isTyping, userName }, ref) => {
        useEffect(() => {
            if (ref && 'current' in ref && ref.current) {
                ref.current.scrollIntoView({ behavior: 'smooth' });
            }
        }, [messages, isTyping, ref]);

        return (
            <ScrollArea className="flex-1 overflow-auto py-4">
                <div className="max-w-4xl mx-auto min-h-[calc(100vh-600px)]">
                    {messages.length === 0 && !isLoading && !isTyping && (
                        <div className="flex flex-col items-center justify-center h-full pt-[7rem] px-4 gap-3 text-center ">
                            <p className="text-4xl text-[#252525] font-semibold">
                                Hi {userName}, let’s get started !
                            </p>
                            <p className="text-lg text-gray-600 mt-2">Are you looking to buy, sell, or rent?</p>
                        </div>
                    )}

                    <div className="space-y-6 p-0">
                        {messages.map((message) => (
                            <div
                                key={message.id}
                                className={cn(
                                    'flex gap-3 group items-start animate-fadeIn',
                                    message.isUser ? 'justify-end' : 'justify-start'
                                )}
                            >
                                <div
                                    className={cn(
                                        'flex flex-col max-w-[75%]',
                                        message.isUser ? 'items-end' : 'items-start'
                                    )}
                                >
                                    <div
                                        className={cn(
                                            'px-6 py-2 rounded-xl text-sm leading-relaxed transition-colors',
                                            message.isUser
                                                ? 'bg-[#E8E8E8] text-[#111827] rounded-2xl ml-12'
                                                : 'bg-transparent text-[#111827] rounded-2xl'
                                        )}
                                    >
                                        <div className="whitespace-pre-wrap break-words"><ReactMarkdown disallowedElements={["img","a"]} unwrapDisallowed>{message.content}</ReactMarkdown></div>
                                    </div>
                                    {!message.isUser && <ChatResponse />}
                                </div>
                            </div>
                        ))}

                        {isTyping && (
                            <div className="flex gap-3 items-end animate-fadeIn">
                                <div className="max-w-[75%] px-4 py-2 rounded-xl bg-transparent text-sm text-[#111827]">
                                    <div className="flex items-center gap-2">
                                        <div className="flex gap-1">
                                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:100ms]" />
                                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:200ms]" />
                                        </div>
                                        <span className="text-xs text-muted-foreground"></span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                <div ref={ref} />
            </ScrollArea>
        );
    }
);

ChatMessages.displayName = 'ChatMessages';
