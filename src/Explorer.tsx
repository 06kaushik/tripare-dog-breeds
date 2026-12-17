import React, {memo, useCallback, useEffect, useMemo, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  SectionList,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Breed, Filters, Groups, initial, matches} from './model';
import {useCatalog, sync} from './store';
import {Photo, Chip, s, label, useColors} from './ui';
export type Routes = {Explore: undefined; Breed: {id: string}};
function FilterSheet({
  groups,
  value,
  close,
  apply,
}: {
  groups: Groups;
  value: Filters;
  close: () => void;
  apply: (f: Filters) => void;
}) {
  const c = useColors();
  const [draft, setDraft] = useState(value);
  function options(
    key: Exclude<keyof Filters, 'min'>,
    title: string,
    values: string[],
  ) {
    const selected = draft[key];
    return (
      <>
        <Text style={[s.heading, {color: c.text}]}>{title}</Text>
        <View style={s.wrap}>
          {values.map(v => (
            <Chip
              key={v}
              selected={selected.includes(v)}
              title={groups[v] || label(v)}
              onPress={() =>
                setDraft({
                  ...draft,
                  [key]: selected.includes(v)
                    ? selected.filter(x => x !== v)
                    : [...selected, v],
                })
              }
            />
          ))}
        </View>
      </>
    );
  }
  return (
    <Modal onRequestClose={close} animationType="slide">
      <SafeAreaView style={[s.flex, {backgroundColor: c.bg}]}>
        <View style={[s.row, s.pad]}>
          <Text style={[s.title, s.flex, {color: c.text}]}>Filters</Text>
          <Chip title="Cancel" onPress={close} />
        </View>
        <ScrollView contentContainerStyle={s.pad}>
          {options(
            'group',
            'Breed group',
            Object.keys(groups).sort((a, b) =>
              groups[a].localeCompare(groups[b]),
            ),
          )}
          {options('size', 'Size', ['Small', 'Medium', 'Large', 'Giant'])}
          {options('coat', 'Coat', [
            'short',
            'medium',
            'long',
            'wire',
            'hairless',
          ])}
          {options('allergy', 'Hypoallergenic', ['Yes', 'No'])}
          {options('traits', 'Temperament', [
            'good_with_children',
            'good_with_dogs',
            'good_with_strangers',
            'trainability',
            'apartment_friendly',
            'energy',
          ])}
          <Text style={{color: c.muted}}>
            Minimum score for all selected traits
          </Text>
          <View style={s.wrap}>
            {[1, 2, 3, 4, 5].map(n => (
              <Chip
                key={n}
                title={n + '+'}
                selected={n === draft.min}
                onPress={() => setDraft({...draft, min: n})}
              />
            ))}
          </View>
        </ScrollView>
        <View style={[s.pad, s.row]}>
          <Chip title="Reset" onPress={() => setDraft(initial)} />
          <Chip title="Apply filters" selected onPress={() => apply(draft)} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}
const Row = memo(function Row({
  b,
  open,
}: {
  b: Breed;
  open: (id: string) => void;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={b.name + ', ' + b.size}
      style={[s.entry, s.row, {backgroundColor: c.card}]}
      onPress={() => open(b.id)}>
      <Photo name={b.name} url={b.images[0]?.thumb || ''} />
      <View style={s.flex}>
        <Text style={[s.heading, {color: c.text}]}>{b.name}</Text>
        <Text numberOfLines={1} style={[s.body, {color: c.muted}]}>
          {[b.size, ...b.tags.slice(0, 2)].join(' · ')}
        </Text>
      </View>
      <Text style={[s.heading, {color: c.brand}]}>›</Text>
    </Pressable>
  );
});
function age(t: number) {
  if (!t) {
    return 'Waiting for first sync';
  }
  const minutes = Math.floor((Date.now() - t) / 60000);
  return (
    'Last synced ' +
    (minutes < 1
      ? 'just now'
      : minutes < 60
      ? minutes + 'm ago'
      : minutes < 1440
      ? Math.floor(minutes / 60) + 'h ago'
      : Math.floor(minutes / 1440) + 'd ago')
  );
}
export function Explorer({
  navigation,
}: NativeStackScreenProps<Routes, 'Explore'>) {
  const c = useColors();
  const {breeds, groups, busy, updated, progress, online, error} = useCatalog();
  const [text, setText] = useState(''),
    [q, setQ] = useState(''),
    [filters, setFilters] = useState(initial),
    [show, setShow] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setQ(text), 250);
    return () => clearTimeout(timer);
  }, [text]);
  const sections = useMemo(() => {
    const data: Record<string, Breed[]> = {};
    for (const b of Object.values(breeds)) {
      if (matches(b, q, filters)) {
        (data[groups[b.group] || 'Other'] ??= []).push(b);
      }
    }
    return Object.keys(data)
      .sort()
      .map(title => ({
        title,
        data: data[title].sort((a, b) => a.name.localeCompare(b.name)),
      }));
  }, [breeds, groups, q, filters]);
  const count = sections.reduce((n, x) => n + x.data.length, 0);
  const active =
    filters.group.length +
    filters.coat.length +
    filters.allergy.length +
    filters.size.length +
    filters.traits.length;
  const open = useCallback(
    (id: string) => navigation.navigate('Breed', {id}),
    [navigation],
  );
  const render = useCallback(
    ({item}: {item: Breed}) => <Row b={item} open={open} />,
    [open],
  );
  return (
    <SafeAreaView style={[s.flex, {backgroundColor: c.bg}]}>
      <View style={s.pad}>
        <View style={s.row}>
          <Text style={[s.eyebrow, {color: c.brand}]}>PAW ATLAS</Text>
          <Text style={{color: c.muted}} accessibilityLiveRegion="polite">
            {!online ? 'Offline · ' : ''}
            {busy ? progress : age(updated)}
          </Text>
        </View>
        <View style={s.row}>
          <Text style={[s.title, s.flex, {color: c.text}]}>Explore breeds</Text>
          <Text style={[s.heading, {color: c.brand}]}>{count}</Text>
        </View>
        <View style={s.row}>
          <TextInput
            accessibilityLabel="Search breeds"
            value={text}
            onChangeText={setText}
            autoCorrect={false}
            clearButtonMode="while-editing"
            placeholder="Name or nickname"
            placeholderTextColor={c.muted}
            style={[s.input, {backgroundColor: c.card, color: c.text}]}
          />
          <Chip
            title={active ? 'Filters · ' + active : 'Filters'}
            selected
            onPress={() => setShow(true)}
          />
        </View>
        {!!error && (
          <Pressable onPress={sync}>
            <Text style={{color: c.brand}}>{error}</Text>
          </Pressable>
        )}
      </View>
      <SectionList
        sections={sections}
        keyExtractor={b => b.id}
        contentContainerStyle={s.list}
        keyboardShouldPersistTaps="handled"
        onRefresh={sync}
        refreshing={busy && !!updated}
        initialNumToRender={9}
        windowSize={3}
        removeClippedSubviews={true}
        maxToRenderPerBatch={4}
        renderItem={render}
        renderSectionHeader={({section}) => (
          <Text
            accessibilityRole="header"
            style={[
              s.section,
              s.heading,
              {color: c.text, backgroundColor: c.bg},
            ]}>
            {section.title} · {section.data.length}
          </Text>
        )}
        ListEmptyComponent={
          <View style={s.pad}>
            <Text style={{color: c.muted}}>
              {busy
                ? 'Loading breeds…'
                : !online && !updated
                ? 'Connect to download the breed directory.'
                : 'No breeds found.'}
            </Text>
            {!busy && (
              <Chip
                title={active || text ? 'Clear search and filters' : 'Retry'}
                onPress={() => {
                  if (!active && !text) {
                    sync();
                  }
                  setFilters(initial);
                  setText('');
                }}
              />
            )}
          </View>
        }
      />
      {show && (
        <FilterSheet
          groups={groups}
          value={filters}
          close={() => setShow(false)}
          apply={f => {
            setFilters(f);
            setShow(false);
          }}
        />
      )}
    </SafeAreaView>
  );
}
