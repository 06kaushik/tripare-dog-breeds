import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  Linking,
  RefreshControl,
  useWindowDimensions,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {Routes} from './Explorer';
import {Breed, scores} from './model';
import {useCatalog, refreshBreed, readGallery} from './store';
import {s, Photo, Chip, useColors, label, Boundary} from './ui';
function range(nums: number[], unit: string) {
  return nums.length
    ? [...new Set(nums)].join('–') + ' ' + unit
    : 'Unavailable';
}
function Overview({b}: {b: Breed}) {
  const c = useColors();
  const facts = [
    ['Life span', range(b.life, 'years')],
    ['Male', range(b.male, 'kg') + ' · ' + range(b.maleHeight, 'cm')],
    ['Female', range(b.female, 'kg') + ' · ' + range(b.femaleHeight, 'cm')],
    ['Origin', b.origin.join(' · ')],
    ['Coat', b.coat.join(' · ')],
    ['Hypoallergenic', b.allergy],
    ['Also known as', b.aliases.join(', ')],
    ['Recognized by', b.clubs.join(', ')],
  ];
  return (
    <>
      <Photo
        wide
        name={b.name}
        url={b.images[0]?.medium || ''}
        fallback={b.images[0]?.thumb}
      />
      <Text style={[s.body, {color: c.text}]}>{b.description}</Text>
      <View style={[s.card, {backgroundColor: c.card}]}>
        {facts.map(([title, value]) => (
          <View key={title} style={s.row}>
            <Text style={[s.flex, {color: c.muted}]}>{title}</Text>
            <Text style={[s.body, s.double, {color: c.text}]}>
              {value || 'Unavailable'}
            </Text>
          </View>
        ))}
      </View>
    </>
  );
}
function Traits({b}: {b: Breed}) {
  const c = useColors();
  return (
    <>
      <View style={s.wrap}>
        {b.tags.map((t, i) => (
          <Text
            key={i}
            style={[s.card, {backgroundColor: c.soft, color: c.brand}]}>
            {label(t)}
          </Text>
        ))}
      </View>
      <View style={[s.card, {backgroundColor: c.card}]}>
        {scores.map((name, i) => {
          const value = b.values[i],
            minutes = name === 'exercise_minutes',
            max = minutes ? 180 : 5;
          return (
            <View accessible key={name} style={s.metric}>
              <View style={s.row}>
                <Text style={[s.flex, s.body, {color: c.text}]}>
                  {label(name)}
                </Text>
                <Text style={{color: c.brand}}>
                  {value == null
                    ? 'Unavailable'
                    : value + (minutes ? ' min / day' : ' / 5')}
                </Text>
              </View>
              <View style={[s.track, {backgroundColor: c.soft}]}>
                <View
                  style={[
                    s.fill,
                    {
                      width: (Math.max(
                        0,
                        Math.min(100, ((value || 0) * 100) / max),
                      ) + '%') as `${number}%`,
                      backgroundColor: c.brand,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
    </>
  );
}
function Gallery({b}: {b: Breed}) {
  const [images, setImages] = useState(b.images);
  useEffect(() => {
    let active = true;
    setImages(b.images);
    if (b.images.length <= 1) {
      readGallery(b.id)
        .then(items => {
          if (active && items.length) {
            setImages(items);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [b]);

  const c = useColors(),
    width = useWindowDimensions().width - 36;
  return (
    <FlatList
      horizontal
      pagingEnabled
      key={width}
      data={images}
      initialNumToRender={1}
      windowSize={3}
      maxToRenderPerBatch={1}
      removeClippedSubviews={true}
      keyExtractor={(_, i) => String(i)}
      ListEmptyComponent={
        <Text style={{color: c.text}}>No photos available.</Text>
      }
      renderItem={({item: p, index}) => (
        <View style={[s.gallery, {width}]}>
          <Photo name={b.name} wide url={p.medium} fallback={p.thumb} />
          <Text style={{color: c.muted}}>
            {index + 1} of {images.length} · Photo by {p.author || 'Unknown'}
          </Text>
          {[
            [p.source || 'Source unavailable', p.link],
            [p.license || 'License unavailable', p.terms],
          ].map(([title, url], i) => (
            <Text
              key={i}
              style={[{color: c.brand}, url ? s.link : undefined]}
              accessibilityRole={url ? 'link' : 'text'}
              onPress={
                url ? () => Linking.openURL(url).catch(() => {}) : undefined
              }>
              {title}
            </Text>
          ))}
        </View>
      )}
    />
  );
}
export function Details({route}: NativeStackScreenProps<Routes, 'Breed'>) {
  const id = route.params.id,
    c = useColors();
  const b = useCatalog(x => x.breeds[id]),
    online = useCatalog(x => x.online);
  const [tab, setTab] = useState('Overview'),
    [error, setError] = useState(false),
    [busy, setBusy] = useState(false);
  const load = React.useCallback(async () => {
    if (!online) {
      return;
    }
    setBusy(true);
    try {
      await refreshBreed(id);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }, [id, online]);
  useEffect(() => {
    load();
  }, [load]);
  if (!b) {
    return <Text style={{color: c.text}}>Breed unavailable</Text>;
  }
  return (
    <ScrollView
      style={{backgroundColor: c.bg}}
      contentContainerStyle={s.pad}
      refreshControl={<RefreshControl refreshing={busy} onRefresh={load} />}>
      <Text style={[s.title, {color: c.text}]}>{b.name}</Text>
      {(!online || error) && (
        <Text style={{color: c.brand}}>
          {online
            ? 'Refresh failed. Showing saved details.'
            : 'Offline · Saved details'}
        </Text>
      )}
      <View style={s.wrap}>
        {['Overview', 'Traits', 'Gallery'].map(t => (
          <Chip
            key={t}
            title={t}
            selected={tab === t}
            onPress={() => setTab(t)}
          />
        ))}
      </View>
      <Boundary key={tab}>
        {tab === 'Overview' ? (
          <Overview b={b} />
        ) : tab === 'Traits' ? (
          <Traits b={b} />
        ) : (
          <Gallery b={b} />
        )}
      </Boundary>
    </ScrollView>
  );
}
