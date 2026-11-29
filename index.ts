import { registerRootComponent } from 'expo';

import App from './App';
import { registerWebPwa } from './src/pwa/registerWebPwa';

// On web, add the PWA manifest + apple-touch-icon so "Add to Home Screen"
// installs with the app's logo. No-op on native.
registerWebPwa();

// Expo's entry point. `registerRootComponent` calls `AppRegistry.registerComponent`
// and ensures the environment is set up correctly whether run in Expo Go or a
// native build.
registerRootComponent(App);
