import { useState } from 'react';

import { TaskList } from '@/features/task-list';
import { todayStr } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { Avatar, Button, Card, confirm, Field, Grid, IconButton, Notice, PageHeader, Row, Screen, SectionTitle, Stack, Txt } from '@/ui/kit';
import { C, S } from '@/ui/theme';

export default function Team() {
  const store = useStore();
  const staff = store.users.filter((u) => u.role === 'staff');
  const t = todayStr();
  const [adding, setAdding] = useState(false);
  const [n, setN] = useState({ name: '', title: '', email: '', phone: '' });
  const [templates, setTemplates] = useState(store.dailyTaskTemplates);
  const [newTpl, setNewTpl] = useState('');

  return (
    <Screen>
      <PageHeader eyebrow="Team" title="Your team" subtitle="Employees sign in to their own app to see today’s board, the care checklist and their tasks."
        right={<Button icon="person-add-outline" title="Add employee" onPress={() => setAdding(true)} />} />

      {adding ? (
        <Card>
          <Stack gap={S.md}>
            <Txt variant="h3">New employee</Txt>
            <Grid min={240} gap={S.md}>
              <Field label="Name" value={n.name} onChangeText={(v) => setN({ ...n, name: v })} />
              <Field label="Job title" value={n.title} onChangeText={(v) => setN({ ...n, title: v })} placeholder="Kennel Tech" />
              <Field label="Email (their sign-in)" value={n.email} onChangeText={(v) => setN({ ...n, email: v })} autoCapitalize="none" keyboardType="email-address" />
              <Field label="Phone" value={n.phone} onChangeText={(v) => setN({ ...n, phone: v })} keyboardType="phone-pad" />
            </Grid>
            <Row gap={S.sm}>
              <Button icon="checkmark" title="Add to team" disabled={!n.name.trim() || !n.email.trim()} onPress={() => {
                store.addStaff({ ...n, name: n.name.trim(), email: n.email.trim().toLowerCase() });
                setN({ name: '', title: '', email: '', phone: '' }); setAdding(false);
              }} />
              <Button variant="ghost" title="Cancel" onPress={() => setAdding(false)} />
            </Row>
            <Txt variant="small">In the live app they get an email invite to download the app and sign in.</Txt>
          </Stack>
        </Card>
      ) : null}

      <Grid min={260} gap={S.md}>
        {staff.map((u) => {
          const mine = store.tasks.filter((x) => x.date === t && x.assigneeId === u.id);
          const care = store.careLogs.filter((c) => c.date === t && c.by === u.id).length;
          return (
            <Card key={u.id}>
              <Row gap={S.md}>
                <Avatar name={u.name} size={44} />
                <Stack gap={2} style={{ flex: 1 }}>
                  <Txt variant="h3">{u.name}</Txt>
                  <Txt variant="small">{u.title || 'Team member'} · {u.phone}</Txt>
                  <Txt variant="small">Today: {mine.filter((x) => x.done).length}/{mine.length} tasks · {care} care checks</Txt>
                </Stack>
                <IconButton icon="trash-outline" label={`Remove ${u.name}`} color={C.muted}
                  onPress={() => confirm(`Remove ${u.name}?`, 'They will no longer be able to sign in.', () => store.removeUser(u.id), 'Remove')} />
              </Row>
            </Card>
          );
        })}
      </Grid>

      <SectionTitle title="Today’s tasks" />
      <TaskList manage />

      <SectionTitle title="Daily checklist" />
      <Card>
        <Stack gap={S.sm}>
          <Txt variant="small">These are added to the team’s list every morning and shared out between employees.</Txt>
          {templates.map((x, i) => (
            <Row key={x + i} gap={S.sm}>
              <Txt style={{ flex: 1 }}>{x}</Txt>
              <IconButton icon="close" label={`Remove ${x}`} color={C.muted} onPress={() => setTemplates(templates.filter((_, j) => j !== i))} />
            </Row>
          ))}
          <Row gap={S.sm} style={{ alignItems: 'flex-end' }}>
            <Stack style={{ flex: 1 }}><Field label="Add a daily task" value={newTpl} onChangeText={setNewTpl} placeholder="e.g. Restock treats" /></Stack>
            <Button small variant="soft" icon="add" title="Add" disabled={!newTpl.trim()} onPress={() => { setTemplates([...templates, newTpl.trim()]); setNewTpl(''); }} />
          </Row>
          {templates.join('|') !== store.dailyTaskTemplates.join('|') ? (
            <Row gap={S.sm} wrap>
              <Button small icon="save-outline" title="Save daily checklist" onPress={() => store.setDailyTemplates(templates)} />
              <Notice tone="muted">Changes apply from tomorrow’s list.</Notice>
            </Row>
          ) : null}
        </Stack>
      </Card>
    </Screen>
  );
}
