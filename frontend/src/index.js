import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './styles/shopii.css';
import App from './App';
// import reportWebVitals from './reportWebVitals';

// Import default export và trích xuất store, persistor
import storage from './redux/store';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import GlobalStyles from '@mui/material/GlobalStyles';
import { ThemeProvider } from '@mui/material/styles';
import { shopiiGlobalStyles, shopiiTheme } from './styles/shopiiTheme';

const { store, persistor } = storage;

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <ThemeProvider theme={shopiiTheme}>
          <GlobalStyles styles={shopiiGlobalStyles} />
          <App />
        </ThemeProvider>
      </PersistGate>
    </Provider>
  </React.StrictMode>
);

// reportWebVitals();
