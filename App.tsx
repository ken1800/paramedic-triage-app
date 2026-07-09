import 'react-native-get-random-values';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { store } from './src/store/store';
import { TriageIntakeScreen } from './src/screens/TriageIntakeScreen';

export default function App() {
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <TriageIntakeScreen />
        <StatusBar style="light" />
      </SafeAreaProvider>
    </Provider>
  );
}
