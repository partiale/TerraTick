"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, LogIn, Sprout } from "lucide-react";
import { api } from "@/lib/api";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ displayName: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!api.hasToken()) {
      return;
    }
    api.me()
      .then(() => router.replace("/"))
      .catch(() => api.clearToken());
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response =
        mode === "login"
          ? await api.login({ email: form.email, password: form.password })
          : await api.register(form);
      if (response.token) {
        api.saveToken(response.token);
      }
      router.replace("/");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-screen w-full max-w-6xl gap-5 px-4 py-8 lg:grid-cols-[1fr_420px] lg:items-center">
      <Card className="p-5 sm:p-8">
        <Button variant="secondary" type="button" onClick={() => router.push("/")}>
          <ArrowLeft size={17} />
          Back
        </Button>
        <div className="mt-8 flex items-center gap-4">
          <Logo />
          <div>
            <p className="mb-1 text-xs font-extrabold uppercase text-clay">TerraTick</p>
            <h1 className="font-serif text-4xl font-semibold leading-tight text-soil">
              {mode === "login" ? "Welcome back" : "Create your workspace"}
            </h1>
          </div>
        </div>

        <Tabs value={mode} onValueChange={(value) => setMode(value as "login" | "register")}>
          <TabsList className="mt-8">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="register">Register</TabsTrigger>
          </TabsList>
        </Tabs>

        <form className="mt-6 grid gap-4" onSubmit={(event) => void submit(event)}>
          {mode === "register" ? (
            <Field label="Display name">
              <Input
                value={form.displayName}
                onChange={(event) => setForm({ ...form, displayName: event.target.value })}
                placeholder="Scheduler steward"
              />
            </Field>
          ) : null}
          <Field label="Email">
            <Input
              required
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="email@example.com"
            />
          </Field>
          <Field label="Password">
            <Input
              required
              type="password"
              minLength={8}
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              placeholder="At least 8 characters"
            />
          </Field>
          {message ? (
            <p className="rounded-lg border border-danger/20 bg-danger/10 px-3 py-2 text-sm font-bold text-danger">
              {message}
            </p>
          ) : null}
          <Button disabled={busy}>
            {busy ? <Loader2 className="spin" size={18} /> : <LogIn size={18} />}
            {mode === "login" ? "Login" : "Register"}
          </Button>
        </form>
      </Card>
      <Card className="grid gap-4 p-6">
        <Sprout size={34} className="text-moss" />
        <h2 className="font-serif text-3xl font-semibold text-soil">A calm command center for scheduled calls.</h2>
        <p className="text-sm font-semibold leading-6 text-soil-soft">
          Sign in to manage shared workspaces across browsers, or return home and create a task locally when you only need this browser.
        </p>
      </Card>
    </main>
  );
}
