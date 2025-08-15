import { useAuth } from '@/lib/auth.contexnt';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { Button, Text, TextInput, useTheme } from 'react-native-paper';

const AuthScreen = () => {
  const [isSignUp, setIsSignUp] = useState<boolean>(false);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string | null>('');

  const theme = useTheme();
  const { signIn, signUp } = useAuth();
  const router = useRouter();

  const handleSwitchMode = () => {
    setIsSignUp((pre) => !pre);
  };

  const handleAuth = async () => {
    if (!email || !password) {
      return setError('Please fill all fields');
    }

    if (password.length < 6)
      return setError('Passrods must bt atleast 6 characters long.');

    setError(null);
    if (isSignUp) {
      const error = await signUp(email, password);
      if (error) return setError(error);
    } else {
      const error = await signIn(email, password);
      if (error) return setError(error);
    }

    router.replace('/');
  };

  return (
    <KeyboardAvoidingView
      //   behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      behavior={'padding'}
      style={styles.container}
    >
      <View style={styles.content}>
        <Text style={styles.title} variant="headlineMedium">
          {isSignUp ? 'Create Account' : 'Welcome Back'}
        </Text>
        <TextInput
          autoCapitalize={'none'}
          label="Email"
          keyboardType="email-address"
          placeholder="example@gmail.com"
          mode="outlined"
          style={styles.input}
          onChangeText={setEmail}
        />
        <TextInput
          autoCapitalize={'none'}
          label="Password"
          placeholder="Your Password..."
          mode="outlined"
          style={styles.input}
          secureTextEntry
          onChangeText={setPassword}
        />

        {error && <Text style={{ color: theme.colors.error }}>{error}</Text>}

        <Button mode="contained" style={styles.button} onPress={handleAuth}>
          {isSignUp ? 'Sign Up' : 'Sign In'}
        </Button>
        <Button mode="text" onPress={handleSwitchMode} style={styles.button}>
          {isSignUp
            ? 'Aldready have an account? Sign in'
            : 'Dont have an account? Sign Up'}
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
};

export default AuthScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
  },
  switchModeButton: {
    marginTop: 16,
  },
});
