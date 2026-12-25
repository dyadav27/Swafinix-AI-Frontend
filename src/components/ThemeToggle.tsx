import { useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"
import { motion } from "framer-motion"
import { useEffect, useState } from "react"

export const ThemeToggle = () => {
    const { theme, setTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    if (!mounted) return null

    const isDark = theme === "dark"

    return (
        <div className="flex items-center gap-3">
            <button
                onClick={() => setTheme(isDark ? "light" : "dark")}
                className="w-14 h-8 bg-muted rounded-full relative flex items-center px-1"
            >
                <motion.div
                    layout
                    transition={{ type: "spring", stiffness: 700, damping: 30 }}
                    className="w-6 h-6 bg-background rounded-full flex items-center justify-center shadow"
                >
                    {isDark ? (
                        <Moon className="w-4 h-4 text-foreground" />
                    ) : (
                        <Sun className="w-4 h-4 text-foreground" />
                    )}
                </motion.div>
            </button>
        </div>
    )
}
