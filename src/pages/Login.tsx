import { API_BASE } from "@/lib/apiBase";
import { useEffect, useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { FcGoogle } from "react-icons/fc"
import { useNavigate } from "react-router-dom"
import { signInWithPopup } from "firebase/auth"
import { auth, googleProvider } from "@/firebase"

export default function SwafinixLogin() {
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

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


    const handleLogin = async () => {
        if (!email || !password) {
            alert("Please fill in both email and password.")
            return
        }

        setLoading(true)

        try {
            const response = await fetch(API_BASE + "/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email, password }),
            })

            const data = await response.json()
            console.log("Fetched user:", data);
            console.log("User type:", data.type);

            if (!response.ok) {
                throw new Error(data.message || "Login failed")
            }

            const token = data.data.token;
            const user = data.data.user;

            localStorage.setItem("token", token)
            localStorage.setItem("user", JSON.stringify(data.data.user))
            console.log(user);
            if (token && user) {
                if (user.type === "Admin") {
                    navigate("/dashboard");
                } else {
                    navigate("/chatpage");
                }
            }

        } catch (err) {
            console.error(err)
            alert(err.message || "Login error")
        } finally {
            setLoading(false)
        }


    }

    return (
        <div className="min-h-screen bg-soft-radial bg-center bg-fixed z-10 flex items-center justify-center px-4">
            <Card className="w-full max-w-md shadow-lg rounded-2xl">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold text-gray-800">Login to Swafinix</CardTitle>
                    <p className="text-sm text-gray-500">Continue your property search</p>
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

                    <Input
                        type="email"
                        placeholder="Email"
                        className="text-sm"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                    <Input
                        type="password"
                        placeholder="Password"
                        className="text-sm"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    <Button
                        className="w-full bg-black text-white hover:bg-gray-900"
                        onClick={handleLogin}
                        disabled={loading}
                    >
                        {loading ? "Logging in..." : "Login"}
                    </Button>

                    <p className="text-xs text-gray-500 text-center">
                        Don’t have an account?{" "}
                        <span
                            className="text-blue-600 font-medium cursor-pointer hover:underline"
                            onClick={() => navigate("/signup")}
                        >
                            Sign up
                        </span>
                    </p>
                </CardContent>
            </Card>
        </div >
    )
}
