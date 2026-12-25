import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Link, useLocation } from "react-router-dom";
const Header = () => {
    const navigate = useNavigate();
    return (
        <header className="sticky t-0 w-[100%] flex justify-center pt-4 z-10 ">
            <div className="relative w-[90%] md:w-[80%] lg:w-[70%] flex items-center px-4 py-2 bg-white/70 rounded-full shadow-sm border border-gray-400">

                {/* Left logo */}
                <div className="flex items-center space-x-2">
                    <span className="text-lg sm:text-2xl font-semibold text-black">Swafinix</span>
                </div>

                {/* Centered Nav */}
                <nav className="hidden lg:flex absolute left-1/2 -translate-x-1/2 gap-8 text-sm font-medium">
                    <a href="#demo">Try a search</a>
                    <a href="#how">How it works</a>
                </nav>

                {/* Right buttons */}
                <div className="ml-auto flex items-center space-x-4">
                    <Link to="/login">
                        <button className="text-sm font-medium text-gray-700 hover:text-black transition-colors duration-200">
                            Login
                        </button>
                    </Link>
                     <Link to="/signup">
                    <Button className="rounded-full px-5 py-2 text-sm bg-black text-white hover:bg-gray-900">
                        Sign up
                    </Button>
                    </Link>
                </div>
            </div>
        </header>

    );
};

export default Header;
