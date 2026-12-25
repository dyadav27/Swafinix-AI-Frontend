import React from 'react';
import { Copy, ThumbsUp, ThumbsDown, RotateCcw, Volume2 } from "lucide-react";

const TooltipIcon = ({ icon: Icon, label }: { icon: any; label: string }) => {
    return (
        <div className="relative flex items-center">
            <Icon className="peer h-8 w-8 p-2 rounded-lg hover:bg-[#eee] cursor-pointer" />
            <span
                className="
                    absolute top-10 left-1/2 -translate-x-1/2
                    bg-black text-white text-xs px-2 py-1 rounded
                    opacity-0 peer-hover:opacity-100
                    pointer-events-none transition-opacity duration-100
                    whitespace-nowrap
                "
            >
                {label}
            </span>
        </div>
    );
};

const ChatResponse: React.FC = () => {
    return (
        <div className="flex gap-2 px-4">
            <TooltipIcon icon={Copy} label="Copy" />
            <TooltipIcon icon={ThumbsUp} label="Like" />
            <TooltipIcon icon={ThumbsDown} label="Dislike" />
            <TooltipIcon icon={RotateCcw} label="Regenerate" />
            <TooltipIcon icon={Volume2} label="Read Aloud" />
        </div>
    );
};

export default ChatResponse;
