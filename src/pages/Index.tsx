import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import SearchSection from "@/components/SimulateLeadSection";
import { HowItWorks } from "@/components/HowWorks";
import { Footer } from "@/components/ui/Footer";

import "@/styles/stars.css"
const Index = () => {
    return (
        <>
            <div className="min-h-screen bg-soft-radial bg-center bg-fixed z-10">
                <div className="relative z-10 min-h-screen bg-grid bg-fixed">
                    <div className="star star-one" />
                    <div className="star star-two" />
                    <div className="star star-three" />
                    <div>
                        <Header />
                        <HeroSection />
                        <SearchSection />
                        <HowItWorks />
                        <Footer />
                    </div>
                </div>
            </div>
        </>

    );
};

export default Index;