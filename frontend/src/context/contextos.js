import { createContext, useContext } from 'react';

export const AuthContext = createContext();
export const UIContext = createContext();

export const useAuth = () => useContext(AuthContext);
export const useUI = () => useContext(UIContext);
