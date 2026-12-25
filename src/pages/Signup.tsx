import { API_BASE } from "@/lib/apiBase";
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { FcGoogle } from "react-icons/fc"
import { signInWithPopup } from "firebase/auth"
import { auth, googleProvider } from "@/firebase"

export default function Signup() {
    const navigate = useNavigate()
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
    })

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        setFormData((prev) => ({ ...prev, [name]: value }))
    }

    const handleGoogleSignup = async () => {
        if (!auth) return;
        try {
            const result = await signInWithPopup(auth, googleProvider)
            const user = result.user
            const idToken = await user.getIdToken()

            // Send Google token to backend for registration/login
            const response = await fetch(API_BASE + "/api/auth/google", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ token: idToken }),
            })

            const data = await response.json()
            if (!response.ok) {
                throw new Error(data.message || "Google signup failed")
            }

            localStorage.setItem("token", data.data.token)
            localStorage.setItem("user", JSON.stringify(data.data.user))

            navigate("/chatpage")
        } catch (err: any) {
            console.error("Google signup error:", err)
            alert(err.message)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        try {
            const response = await fetch(API_BASE + "/api/auth/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(formData),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || "Signup failed")
            }

            localStorage.setItem("token", data.data.token)
            localStorage.setItem("user", JSON.stringify(data.data.user))

            navigate("/chatpage")
        } catch (error: any) {
            console.error("Signup error:", error)
            alert(error.message)
        }
    }

    return (
        <div className="min-h-screen bg-soft-radial bg-center bg-fixed z-10 flex items-center justify-center px-4">
            <Card className="w-full max-w-md shadow-lg rounded-2xl">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold text-gray-800">Create Account</CardTitle>
                    <p className="text-sm text-gray-500">Sign up and start using Swafinix powered by AI</p>
                </CardHeader>
                <CardContent className="space-y-4">
                    {auth && <>
                    <Button
                        variant="outline"
                        className="w-full flex items-center gap-2 justify-center text-sm"
                        onClick={() => {
                            handleGoogleSignup()
                        }}
                    >
                        <FcGoogle className="text-lg" />
                        Continue with Google
                    </Button>

                    <Separator className="my-2" />
                    </>}

                    <form onSubmit={handleSubmit} className="space-y-3">
                        <Input
                            type="text"
                            name="name"
                            placeholder="Full Name"
                            className="text-sm"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />
                        <Input
                            type="email"
                            name="email"
                            placeholder="Email"
                            className="text-sm"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                        <Input
                            type="password"
                            name="password"
                            placeholder="Password"
                            className="text-sm"
                            value={formData.password}
                            onChange={handleChange}
                            required
                        />
                        <Button
                            type="submit"
                            className="w-full bg-black text-white hover:bg-gray-900"
                        >
                            Sign Up
                        </Button>
                    </form>

                    <p className="text-xs text-gray-500 text-center">
                        Already have an account?{" "}
                        <span
                            className="text-blue-600 font-medium cursor-pointer hover:underline"
                            onClick={() => navigate("/login")}
                        >
                            Log in
                        </span>
                    </p>
                </CardContent>
            </Card>
        </div>
    )
}
