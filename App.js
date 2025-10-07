// App.js
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { auth, getUserProfile, saveUserProfile } from "./firebase";
import CalendarScreen from "./screens/CalendarScreen";
import FeedScreen from "./screens/FeedScreen";
import LoginScreen from "./screens/LoginScreen";
import NewEventScreen from "./screens/NewEventScreen";
import ProfileScreen from "./screens/ProfileScreen";
import RegisterScreen from "./screens/RegisterScreen";
import { askNotificationPermission } from "./utils/notifications";

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

function TabsApp({ user, profile }) {
  return (
    <Tabs.Navigator screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="Feed">{() => <FeedScreen user={user} profile={profile} />}</Tabs.Screen>
      <Tabs.Screen name="Calendario">{() => <CalendarScreen user={user} profile={profile} />}</Tabs.Screen>
      <Tabs.Screen name="Perfil">{() => <ProfileScreen user={user} profile={profile} />}</Tabs.Screen>
    </Tabs.Navigator>
  );
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const FAMILY_FALLBACK = "familia_martin_2025"; // <-- cámbialo si quieres

  useEffect(() => {
    (async () => { try { await askNotificationPermission(); } catch {} })();

    const unsub = onAuthStateChanged(auth, async (u) => {
      console.log("👤 onAuthStateChanged uid:", u?.uid);
      if (!u) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUser(u);

      // Intentar obtener/crear perfil, pero NO bloquear la navegación si falla
      try {
        let p = await getUserProfile(u.uid);
        if (!p?.familyId) {
          const newProfile = { displayName: u.email || "Usuario", familyId: FAMILY_FALLBACK };
          await saveUserProfile(u.uid, newProfile);
          p = newProfile;
          console.log("📝 Perfil creado en Firestore", p);
        } else {
          console.log("📄 Perfil leído de Firestore", p);
        }
        setProfile(p);
      } catch (e) {
        console.log("⚠️ No se pudo leer/crear perfil en Firestore. Usando fallback en memoria.", e);
        setProfile({ displayName: u.email || "Usuario", familyId: FAMILY_FALLBACK, _fallback: true });
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

// En App.js, reemplaza el return donde decides qué pantalla mostrar:

if (loading || (user && !profile)) {
  return (
    <View style={{ flex:1, alignItems:"center", justifyContent:"center", gap:6 }}>
      <ActivityIndicator size="large" />
      <Text>Cargando…</Text>
    </View>
  );
}

return (
  <NavigationContainer>
    <Stack.Navigator>
      {user && profile ? (   // 👈 ahora pedimos profile también
        <>
          <Stack.Screen name="Home" options={{ headerShown: false }}>
            {() => <TabsApp user={user} profile={profile} />}
          </Stack.Screen>
          <Stack.Screen name="NewEvent" options={{ title: "Nuevo Evento" }}>
            {() => <NewEventScreen user={user} profile={profile} />}
          </Stack.Screen>
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} options={{ title: "Ingresar" }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: "Crear cuenta" }} />
        </>
      )}
    </Stack.Navigator>
  </NavigationContainer>
);

}
