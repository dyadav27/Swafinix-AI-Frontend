import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { ChatDemo } from "./ChatDemo";
import { MessageSquare, Target, BarChart3 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const steps = [
    {
        id: 1,
        title: "Engage",
        description:
            "Start with your location and whether you want to buy or rent. Use the microphone or the search filters.",
        icon: MessageSquare,
    },
    {
        id: 2,
        title: "Qualify",
        description:
            "Compare listings and edit the preferences captured during your call. You choose whether to share a summary.",
        icon: Target,
    },
    {
        id: 3,
        title: "Score",
        description:
            "Shared enquiries are grouped by timeline, budget and follow-up preference. Contact details are optional.",
        icon: BarChart3,
    },
];

export const HowItWorks = () => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isAutoLooping, setIsAutoLooping] = useState(true); // Track auto-loop state
    const activeStep = steps[currentIndex];

    // Auto-looping every 5 seconds when active
    useEffect(() => {
        if (!isAutoLooping) return; // Skip if auto-looping is paused

        const interval = setInterval(() => {
            setCurrentIndex((prevIndex) => (prevIndex + 1) % steps.length);
        }, 5000);

        return () => clearInterval(interval);
    }, [isAutoLooping]);

    // Handle card click
    const handleCardClick = (index: number) => {
        setCurrentIndex(index); // Set the clicked step as active
        setIsAutoLooping(false); // Pause auto-looping
        // Optionally resume auto-looping after a delay
        setTimeout(() => setIsAutoLooping(true), 10000); // Resume after 10s
    };

    // Animation variants for the description
    const descriptionVariants = {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.4, 0, 0.2, 1] } },
        exit: { opacity: 0, y: -20, transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1] } },
    };

    return (
        <section id="how" className="py-16 z-0 max-w-6xl mx-auto">
            <div className="container mx-auto px-4">
                <div className="flex flex-row gap-12">
                    {/* Left Column */}
                    <div className="space-y-6 w-[40%]">
                        <h2 className="text-3xl font-bold text-foreground">How It Works</h2>
                        <p className="text-muted-foreground text-sm">
                            Search for homes, compare listings and choose what to share with the sales team.
                        </p>

                        {/* Step Cards */}
                        <div className="flex flex-row gap-4 items-end">
                            {steps.map((step, index) => {
                                const Icon = step.icon;
                                const isActive = currentIndex === index;
                                return (
                                    <div key={step.id} className="flex flex-col items-center">
                                        <Card
                                            className={`flex items-center w-[6rem] gap-2 p-2 ${isActive ? "bg-primary primary text-primary-foreground" : "bg-white border border-gray-400"
                                                } rounded-lg transition-all duration-500 ease-\[cubic-bezier(0.4,0,0.2,1)\]`}
                                            onClick={() => handleCardClick(index)}// Updated colors
                                        >
                                            <Icon className="w-4 h-4" />
                                            <span className="text-sm">{step.title}</span>
                                        </Card>
                                        {isActive && (
                                            <motion.div
                                                layoutId="underline"
                                                variants={{
                                                    initial: { opacity: 0, scale: 0.8 },
                                                    animate: { opacity: 1, scale: 1, transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1] } },
                                                    exit: { opacity: 0, scale: 0.8, transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] } },
                                                }}
                                                initial="initial"
                                                animate="animate"
                                                exit="exit"
                                                className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent border-t-primary mt-1" // Updated border color
                                            />
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Animated Step Description */}
                        <div className="mt-4 min-h-[90px]">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={activeStep.id}
                                    initial="initial"
                                    animate="animate"
                                    exit="exit"
                                    className="text-sm min-h-[165px] text-muted-foreground bg-white p-4 rounded-lg shadow-sm leading-relaxed border border-gray-400" // Updated background
                                >
                                    {activeStep.description}
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* Right Column - Chat UI */}
                    <div className="flex-1">
                        <ChatDemo />
                    </div>
                </div>
            </div>
        </section>
    );
};