import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Settings, Mail, Calendar, Shield } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { PageShell } from "@/components/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/account")({ component: AccountPage });

function AccountPage() {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [emailSaving, setEmailSaving] = useState(false);
  const [form, setForm] = useState({ displayName: "", firstName: "", lastName: "", phone: "", email: "" });

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const current = profile ?? null;
  const value = (key: keyof typeof form) => form[key] || (key === "displayName" ? current?.display_name ?? "" : key === "firstName" ? current?.first_name ?? "" : key === "lastName" ? current?.last_name ?? "" : key === "phone" ? current?.phone ?? "" : user?.email ?? "");

  async function saveProfile() {
    setSaving(true);
    const { error } = await supabase.rpc("update_my_profile" as never, { p_display_name: value("displayName"), p_first_name: value("firstName"), p_last_name: value("lastName"), p_phone: value("phone") } as never);
    setSaving(false);
    if (error) toast.error(error.message); else toast.success("Profile saved");
  }

  async function changeEmail() {
    const nextEmail = value("email").trim();
    if (!nextEmail || nextEmail === user?.email) return;
    setEmailSaving(true);
    const { error } = await supabase.auth.updateUser({ email: nextEmail });
    setEmailSaving(false);
    if (error) toast.error(error.message); else toast.success("Confirm the email change from the message sent by Supabase.");
  }

  const { data: roles } = useQuery({
    queryKey: ["user-roles", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user!.id);
      if (error) throw error;
      return (data ?? []).map((r) => r.role);
    },
  });

  if (!user) {
    return (
      <PageShell>
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold">Sign in required</h1>
          <p className="mt-2 text-muted-foreground">Please sign in to access your account settings.</p>
          <Button asChild className="mt-4">
            <Link to="/auth">Sign in</Link>
          </Button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <section className="border-b bg-gradient-to-b from-primary/5 to-transparent">
        <div className="mx-auto max-w-3xl px-4 py-14">
          <Settings className="h-6 w-6 text-primary mb-3" />
          <h1 className="font-display text-3xl font-bold">Account settings</h1>
          <p className="mt-1 text-muted-foreground">Manage your profile and preferences.</p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Editable profile
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Display name" value={value("displayName")} onChange={(next) => setForm((state) => ({ ...state, displayName: next }))} />
            <Field label="Phone" value={value("phone")} onChange={(next) => setForm((state) => ({ ...state, phone: next }))} />
            <Field label="First name" value={value("firstName")} onChange={(next) => setForm((state) => ({ ...state, firstName: next }))} />
            <Field label="Last name" value={value("lastName")} onChange={(next) => setForm((state) => ({ ...state, lastName: next }))} />
            <div className="md:col-span-2"><Button onClick={saveProfile} disabled={saving}>{saving ? "Saving..." : "Save profile"}</Button></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Mail className="h-4 w-4" />Email address</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-3"><div className="min-w-64 flex-1"><Input type="email" value={value("email")} onChange={(event) => setForm((state) => ({ ...state, email: event.target.value }))} /></div><Button variant="outline" onClick={changeEmail} disabled={emailSaving}>{emailSaving ? "Sending..." : "Change email"}</Button></CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Roles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {(roles ?? []).length === 0 ? (
                <Badge variant="outline">No special roles</Badge>
              ) : (
                roles!.map((role) => (
                  <Badge key={role} variant="secondary" className="capitalize">
                    {role.replace(/_/g, " ")}
                  </Badge>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {profile?.created_at && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Member since
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {new Date(profile.created_at).toLocaleDateString()}
              </p>
            </CardContent>
          </Card>
        )}

        <Button
          variant="destructive"
          onClick={() => supabase.auth.signOut()}
        >
          Sign out
        </Button>
      </section>
    </PageShell>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <div><label className="text-sm font-medium">{label}</label><Input value={value} onChange={(event) => onChange(event.target.value)} /></div>;
}
