import React from 'react';
import {StatusBar, useColorScheme} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {Explorer, Routes} from './src/Explorer';
import {Details} from './src/Details';
import {Boundary, useColors} from './src/ui';
import {useSync} from './src/store';
const Stack = createNativeStackNavigator<Routes>();
function screen({children}: React.PropsWithChildren) {
  return <Boundary>{children}</Boundary>;
}
export default function App() {
  useSync();
  const dark = useColorScheme() === 'dark',
    c = useColors();
  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle={dark ? 'light-content' : 'dark-content'}
        backgroundColor={c.bg}
      />
      <Boundary>
        <NavigationContainer theme={dark ? DarkTheme : DefaultTheme}>
          <Stack.Navigator
            screenLayout={screen}
            screenOptions={{
              headerStyle: {backgroundColor: c.bg},
              headerTintColor: c.brand,
              headerShadowVisible: false,
            }}>
            <Stack.Screen
              name="Explore"
              component={Explorer}
              options={{headerShown: false}}
            />
            <Stack.Screen
              name="Breed"
              component={Details}
              options={{title: 'Breed guide'}}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </Boundary>
    </SafeAreaProvider>
  );
}
