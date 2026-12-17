import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  useColorScheme,
  Button,
} from 'react-native';
import {picture} from './photos';
import {useCatalog} from './store';
const light = {
  bg: '#F6F5EF',
  card: '#FFFFFF',
  text: '#192F2B',
  muted: '#526762',
  brand: '#11654F',
  soft: '#DDF1E7',
  line: '#DBE3DC',
  active: '#FFFFFF',
};
const night = {
  bg: '#101C19',
  card: '#1B2C28',
  text: '#F4F5ED',
  muted: '#B0C6BF',
  brand: '#95E5BE',
  soft: '#29483D',
  line: '#345149',
  active: '#10291F',
};
export const useColors = () => (useColorScheme() === 'dark' ? night : light);
export const label = (t: string) =>
  t.charAt(0).toUpperCase() + t.slice(1).replace(/_/g, ' ');
export function Chip({
  title,
  onPress,
  selected = false,
}: {
  title: string;
  onPress: () => void;
  selected?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{selected}}
      onPress={onPress}
      style={[s.chip, {backgroundColor: selected ? c.brand : c.soft}]}>
      <Text style={[s.bold, {color: selected ? c.active : c.brand}]}>
        {title}
      </Text>
    </Pressable>
  );
}
export function Photo({
  url,
  name,
  wide = false,
  fallback = '',
}: {
  url: string;
  name: string;
  wide?: boolean;
  fallback?: string;
}) {
  const c = useColors(),
    online = useCatalog(x => x.online);
  const [uri, setUri] = useState('');
  useEffect(() => {
    let alive = true;
    setUri('');
    picture(url, online, () => alive)
      .catch(() => '')
      .then(value => value || picture(fallback, false))
      .then(value => {
        if (alive) {
          setUri(value);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [url, online, fallback]);
  return (
    <View style={[wide ? s.hero : s.thumb, {backgroundColor: c.soft}]}>
      {uri ? (
        <Image
          accessibilityLabel={name}
          source={{uri}}
          style={StyleSheet.absoluteFill}
          resizeMethod="resize"
          fadeDuration={0}
          resizeMode={wide ? 'contain' : 'cover'}
          onError={() => setUri('')}
        />
      ) : (
        <Text style={[s.title, {color: c.brand}]}>{name.slice(0, 1)}</Text>
      )}
    </View>
  );
}
export class Boundary extends React.Component<
  React.PropsWithChildren,
  {failed: boolean}
> {
  state = {failed: false};
  static getDerivedStateFromError() {
    return {failed: true};
  }
  render() {
    return this.state.failed ? (
      <View style={s.problem}>
        <Text>Couldn’t display this section.</Text>
        <Button
          title="Try again"
          onPress={() => this.setState({failed: false})}
        />
      </View>
    ) : (
      this.props.children
    );
  }
}
export const s = StyleSheet.create({
  flex: {flex: 1},
  bold: {fontWeight: '600'},
  double: {flex: 2},
  metric: {gap: 6, paddingVertical: 5},
  track: {borderRadius: 5},
  fill: {height: 8, borderRadius: 5},
  gallery: {gap: 12},
  link: {textDecorationLine: 'underline'},
  problem: {padding: 40, backgroundColor: 'white'},
  pad: {padding: 18, gap: 14},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12},
  wrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {
    minHeight: 42,
    paddingHorizontal: 15,
    justifyContent: 'center',
    borderRadius: 24,
  },
  title: {fontSize: 30, fontWeight: '800', letterSpacing: -1},
  heading: {fontSize: 18, fontWeight: '700'},
  body: {fontSize: 15, lineHeight: 23},
  card: {borderRadius: 19, padding: 14, gap: 10},
  thumb: {
    height: 68,
    width: 68,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hero: {
    width: '100%',
    height: 245,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  eyebrow: {fontWeight: '800', letterSpacing: 2, fontSize: 11},
  input: {
    flex: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 16,
  },
  section: {paddingVertical: 12},
  entry: {padding: 10, borderRadius: 20, marginBottom: 9},
  list: {paddingHorizontal: 18, paddingBottom: 36},
});
