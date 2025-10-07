import { signInWithEmailAndPassword } from "firebase/auth";
import { useState } from "react";
import { Alert, Button, KeyboardAvoidingView, Platform, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth } from "../firebase";

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [secure, setSecure] = useState(true);
  const [loading, setLoading] = useState(false);

  async function onLogin() {
    if (!email.trim() || !pass) {
      Alert.alert("Faltan datos", "Ingresa email y contraseña.");
      return;
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), pass);
    } catch (e) {
      if (e.code === "auth/invalid-credential") {
        Alert.alert("Credenciales inválidas", "Correo o contraseña incorrectos.");
      } else if (e.code === "auth/user-not-found") {
        Alert.alert("Usuario no existe", "Crea una cuenta primero.");
      } else if (e.code === "auth/too-many-requests") {
        Alert.alert("Demasiados intentos", "Espera un momento y vuelve a intentar.");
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
          <Text style={{ fontSize:24, fontWeight:"600", marginBottom:16 }}>MartinApp</Text>

          <TextInput
            placeholder="Email"
            placeholderTextColor="#888"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            style={{ borderWidth:1, borderRadius:8, padding:12, marginBottom:12, borderColor:"#ccc" }}
          />

          <View style={{ position:"relative" }}>
            <TextInput
              placeholder="Contraseña"
              placeholderTextColor="#888"
              value={pass}
              onChangeText={setPass}
              secureTextEntry={secure}
              style={{ borderWidth:1, borderRadius:8, padding:12, paddingRight:80, marginBottom:12, borderColor:"#ccc" }}
            />
            <TouchableOpacity onPress={() => setSecure(s => !s)} style={{ position:"absolute", right:8, top:8, padding:8 }}>
              <Text style={{ color:"#007AFF" }}>{secure ? "Mostrar" : "Ocultar"}</Text>
            </TouchableOpacity>
          </View>

          <Button title={loading ? "Ingresando..." : "Ingresar"} onPress={onLogin} disabled={loading} />

          <Text style={{ textAlign:"center", marginTop:16 }}>
            ¿No tienes cuenta?
            <Text style={{ color:"blue" }} onPress={() => navigation.navigate("Register")}> Regístrate</Text>
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
