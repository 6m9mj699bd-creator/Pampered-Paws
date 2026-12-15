/** Today's team checklist. Employees tick tasks off; the owner can also assign and delete. */
import { useState } from 'react';
import { Pressable } from 'react-native';

import { fmtTime, todayStr } from '@/lib/dates';
import { useLookups, useSession, useStore } from '@/lib/store';
import { Avatar, Button, Card, Chips, EmptyState, Field, IconButton, Ionicons, Row, Stack, Txt } from '@/ui/kit';
import { C, S } from '@/ui/theme';

export function TaskList({ manage }: { manage?: boolean }) {
  const store = useStore();
  const { user: me } = useSession();
  const { user } = useLookups();
  const [filter, setFilter] = useState<'mine' | 'all'>(manage ? 'all' : 'mine');
  const [title, setTitle] = useState('');
  const staff = store.users.filter((u) => u.role === 'staff');
  const [assignee, setAssignee] = useState<string>(manage ? 'anyone' : me?.id ?? 'anyone');
  if (!me) return null;
  const t = todayStr();
  const today = store.tasks.filter((x) => x.date === t);
  const list = today.filter((x) => filter === 'all' || x.assigneeId === me.id || x.assigneeId === null).sort((a, b) => Number(a.done) - Number(b.done));
  const done = list.filter((x) => x.done).length;

  const add = () => {
    if (!title.trim()) return;
    store.addTask({ title: title.trim(), date: t, assigneeId: assignee === 'anyone' ? null : assignee, createdBy: me.id });
    setTitle('');
  };

  return (
    <Stack gap={S.md}>
      <Row style={{ justifyContent: 'space-between' }} wrap>
        {!manage ? <Chips value={filter} onChange={setFilter} options={[{ value: 'mine', label: 'My tasks' }, { value: 'all', label: 'Whole team' }]} /> : <Txt variant="h3">Today’s checklist</Txt>}
        <Txt variant="label">{done} of {list.length} done</Txt>
      </Row>
      {list.length ? (
        <Card padded={false}>
          {list.map((x, i) => {
            const who = user(x.assigneeId);
            return (
              <Row key={x.id} gap={S.md} style={{ paddingHorizontal: S.lg, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                <Pressable onPress={() => store.toggleTask(x.id, me.id)} accessibilityRole="checkbox" accessibilityState={{ checked: x.done }} hitSlop={8}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, flex: 1 }}>
                  <Ionicons name={x.done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={x.done ? C.ok : C.muted} />
                  <Stack gap={2} style={{ flex: 1 }}>
                    <Txt style={x.done ? { textDecorationLine: 'line-through', color: C.muted } : undefined}>{x.title}</Txt>
                    <Txt variant="small">
                      {x.done ? `Done by ${user(x.doneBy)?.name.split(' ')[0] ?? 'team'}${x.doneAt ? ' at ' + fmtTime(x.doneAt) : ''}` : who ? `Assigned to ${who.id === me.id ? 'you' : who.name.split(' ')[0]}` : 'Anyone'}
                    </Txt>
                  </Stack>
                </Pressable>
                {who && !x.done ? <Avatar name={who.name} size={28} /> : null}
                {manage ? <IconButton icon="trash-outline" label="Delete task" color={C.muted} onPress={() => store.deleteTask(x.id)} /> : null}
              </Row>
            );
          })}
        </Card>
      ) : (
        <EmptyState icon="checkmark-done-outline" title="All clear" text="No tasks for today." />
      )}
      <Card>
        <Stack gap={S.sm}>
          <Txt variant="h3">Add a task for today</Txt>
          <Field label="Task" value={title} onChangeText={setTitle} placeholder="e.g. Give Max his evening meds" />
          <Chips value={assignee} onChange={setAssignee} options={[{ value: 'anyone', label: 'Anyone' }, ...staff.map((s) => ({ value: s.id, label: s.id === me.id ? 'Me' : s.name.split(' ')[0] }))]} />
          <Button small icon="add" title="Add task" disabled={!title.trim()} onPress={add} />
        </Stack>
      </Card>
    </Stack>
  );
}
