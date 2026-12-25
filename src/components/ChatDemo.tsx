import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence, Variants } from "framer-motion";

interface Message {
    id: number;
    type: "user" | "bot";
    content: string;
    timestamp: string;
}

export const ChatDemo = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [currentStep, setCurrentStep] = useState(0);
    const messagesContainerRef = useRef<HTMLDivElement>(null); // Ref for the scrollable container

    const demoScript = [
        { type: "bot", content: "Hi! I'm here to help you find the perfect solution. What brings you here today?" },
        { type: "user", content: "I'm looking for help with my business growth" },
        { type: "bot", content: "That's great! Tell me more about your current challenges. What's your biggest obstacle right now?" },
        { type: "user", content: "We're struggling with lead generation and customer engagement" },
        { type: "bot", content: "I understand. Based on what you've shared, I can see you need better customer engagement tools. Let me analyze your needs..." },
        { type: "bot", content: "✅ Analysis complete! You're a perfect fit for our Premium plan. Here's your personalized recommendation:" },
    ];

    useEffect(() => {
        const timer = setTimeout(() => {
            if (currentStep < demoScript.length) {
                const newMessage: Message = {
                    id: currentStep + 1,
                    type: demoScript[currentStep].type as "user" | "bot",
                    content: demoScript[currentStep].content,
                    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                };
                setMessages((prev) => [...prev, newMessage]);
                setCurrentStep((prev) => prev + 1);
            }
        }, currentStep === 0 ? 1000 : 3000);

        return () => clearTimeout(timer);
    }, [currentStep]);

    useEffect(() => {
        // Scroll the messages container to the bottom
        if (messagesContainerRef.current) {
            messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
        }
    }, [messages]);

    const resetDemo = () => {
        setMessages([]);
        setCurrentStep(0);
    };

    // Animation variants for messages
    const messageVariants: Variants = {
        initial: (type: "user" | "bot") => ({
            opacity: 0,
            y: 10,
            x: type === "user" ? 20 : -20,
        }),
        animate: {
            opacity: 1,
            y: 0,
            x: 0,
            transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] },
        },
        exit: {
            opacity: 0,
            y: -10,
            transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
        },
    };

    // Animation variants for typing dots
    const dotVariants: Variants = {
        initial: { y: 0 },
        animate: (i: number) => ({
            y: [0, -4, 0],
            transition: {
                repeat: Infinity,
                duration: 0.6,
                delay: i * 0.15,
                ease: "easeInOut",
            },
        }),
    };

    return (
        <Card
            className="w-full max-w-2xl ml-auto h-96 flex flex-col bg-card border border-gray-300 rounded-xl"
            style={{
                boxShadow: "0 -5px 10px rgba(40, 40, 40, 0.1)",
            }}
        >
            {/* Chat Header */}
            <div className="flex items-center gap-3 p-4 border-b border-border">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                    <MessageCircle className="w-4 h-4 text-primary-foreground" />
                </div>
                <div>
                    <h3 className="font-medium text-sm text-foreground">AI Assistant</h3>
                    <p className="text-xs text-muted-foreground">Always online</p>
                </div>
                <Button variant="ghost" size="sm" onClick={resetDemo} className="ml-auto text-xs">
                    Reset Demo
                </Button>
            </div>

            {/* Messages */}
            <div
                ref={messagesContainerRef} // Attach ref to the scrollable container
                className="flex-1 overflow-y-auto p-4 space-y-4"
            >
                <AnimatePresence>
                    {messages.map((message) => (
                        <motion.div
                            key={message.id}
                            variants={messageVariants}
                            initial="initial"
                            animate="animate"
                            exit="exit"
                            custom={message.type}
                            className={`flex gap-2 ${message.type === "user" ? "justify-end" : "justify-start"}`}
                        >
                            <div
                                className={`max-w-[80%] rounded-lg p-2 text-sm ${message.type === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                                    }`}
                            >
                                {message.content}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
                {currentStep < demoScript.length && (
                    <motion.div
                        className="flex gap-2 justify-start"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] } }}
                        exit={{ opacity: 0, transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] } }}
                    >
                        <div className="bg-muted rounded-lg p-2 text-sm">
                            <div className="flex gap-1">
                                {[0, 1, 2].map((i) => (
                                    <motion.div
                                        key={i}
                                        className="w-2 h-2 bg-muted-foreground rounded-full"
                                        variants={dotVariants}
                                        initial="initial"
                                        animate="animate"
                                        custom={i}
                                    />
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
                <div /> {/* Removed messagesEndRef since it's no longer needed */}
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-border">
                <div className="flex gap-2">
                    <div className="flex-1 bg-input border border-border rounded-md px-3 py-2 text-sm text-muted-foreground">
                        Type your message...
                    </div>
                    <Button size="sm" className="px-3">
                        <Send className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </Card>
    );
};