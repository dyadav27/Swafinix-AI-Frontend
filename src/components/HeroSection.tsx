import { Button } from "@/components/ui/button";
import HeroWave from "./HeroWave";
import { ArrowBigRight, ArrowRight } from "lucide-react";


const HeroSection = () => {
    return (
        <section className="w-full py-20 pt-[4rem] bg-transparent text-center flex flex-col items-center">
            <HeroWave />

            <div className="max-w-4xl mx-auto px-6">
                <h1 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight">
                    Find a home with your voice
                </h1>
                <p className="mt-6 text-lg text-gray-600">
                    Tell Swafinix where you want to live and what you want to spend.
                    Compare advertised prices and save your favourite homes.
                </p>
                <div className="mt-8 flex justify-center gap-4 align-middle">
                    <Button onClick={() => location.assign("#demo")} className="px-6 py-3 bg-black text-white text-center rounded-full text-sm hover:bg-gray-800">
                        Demo <ArrowRight />
                    </Button>
                    <Button onClick={() => location.assign("#how")} className="px-6 py-3 text-sm bg-transparent text-center text-gray-800 hover:text-black hover:bg-transparent border-[1px] rounded-full border-gray-800">
                        Learn More
                    </Button>
                </div>
            </div>
        </section >
    );
};

export default HeroSection;