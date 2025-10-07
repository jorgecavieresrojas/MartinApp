import { createUserWithEmailAndPassword } from "firebase/auth";
import { useState } from "react";
import { Alert, Button, KeyboardAvoidingView, Platform, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, saveUserProfile } from "../firebase";

export default function RegisterScreen() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [loading, setLoading] = useState(false);

  async function onRegister() {
    if (!email.trim() || !pass) {
      Alert.alert("Faltan datos", "Ingresa email y contraseña (mínimo 6).");
      return;
    }
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
      try {
        await saveUserProfile(cred.user.uid, { displayName: email.trim(), familyId: "familia_martin_2025" });
      } catch (e) {
        console.log("WARN perfil:", e);
      }
    } catch (e) {
      if (e.code === "auth/email-already-in-use") {
        Alert.alert("Correo ya registrado", "Intenta iniciar sesión.");
      } else if (e.code === "auth/invalid-email") {
        Alert.alert("Email inválido", "Revisa el formato del correo.");
      } else if (e.code === "auth/weak-password") {
        Alert.alert("Contraseña débil", "Debe tener al menos 6 caracteres.");
      } else {
        Alert.alert("Error", e.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex:1 }}>
      <KeyboardAvoidingView style={{ flex:1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={{ flex:1, padding:16, justifyContent:"center" }}>
          <Text style={{ fontSize:24, fontWeight:"600", marginBottom:16 }}>Crear cuenta</Text>
          <TextInput
            placeholder="Email"
            placeholderTextColor="#888"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            style={{ borderWidth:1, borderRadius:8, padding:12, marginBottom:12, borderColor:"#ccc" }}
          />
          <TextInput
            placeholder="Contraseña"
            placeholderTextColor="#888"
            secureTextEntry
            value={pass}
            onChangeText={setPass}
            style={{ borderWidth:1, borderRadius:8, padding:12, marginBottom:12, borderColor:"#ccc" }}
          />
          <Button title={loading ? "Creando..." : "Registrarme"} onPress={onRegister} disabled={loading} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
