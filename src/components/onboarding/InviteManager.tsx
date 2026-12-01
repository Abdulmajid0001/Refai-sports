import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function InviteManager({ leagueId }: { leagueId: string | null }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [inviteLink, setInviteLink] = useState('');

  const { data } = useQuery({
    queryKey: ['team-invites', leagueId],
    enabled: !!leagueId,
    queryFn: async () => {
      const { data, error } = await supabase.from('team_invites').select('*').eq('league_registration_id', leagueId!).order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  async function createInvite() {
    if (!user || !leagueId) return toast.error('Create a league first');
    const { data, error } = await supabase.rpc('create_team_owner_invitation' as never, { p_league_registration_id: leagueId, p_email: email } as never);
    if (error) return toast.error(error.message);
    const invitation = (data as unknown as Array<{ token: string }> | null)?.[0];
    if (!invitation?.token) return toast.error('Could not create a team invitation');
    setEmail('');
    setInviteLink(`${window.location.origin}/auth?invite=${encodeURIComponent(invitation.token)}`);
    toast.success('Team Owner invitation created');
    qc.invalidateQueries({ queryKey: ['team-invites', leagueId] });
  }

  return (
    <Card>
      <CardHeader><CardTitle>Invite a Team Owner</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-[1fr_auto]"><div><Label>Team owner email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div><Button className="self-end" onClick={createInvite}>Create invitation</Button></div>
        {inviteLink && <div className="space-y-2 rounded-md border bg-muted/30 p-3"><Label>Share this link with the invited Team Owner</Label><div className="break-all text-sm">{inviteLink}</div><Button type="button" size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(inviteLink); toast.success('Invitation link copied'); }}>Copy link</Button></div>}
        <div className="space-y-2">{(data ?? []).map((invite: any) => <div key={invite.id} className="rounded border p-3 text-sm"><div className="text-muted-foreground">{invite.email || 'No email'} / {invite.used_at ? 'Team submitted' : 'Awaiting Team Owner'}</div></div>)}</div>
      </CardContent>
    </Card>
  );
}
