import { signOut } from "firebase/auth";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth } from "../firebase";

export default function ProfileScreen({ user, profile }) {
  return (
    <SafeAreaView style={{ flex:1 }}>
      <View style={{ flex:1, padding:16, justifyContent:"center", alignItems:"center", gap:8 }}>
        <Text style={{ fontSize:18, fontWeight:"600" }}>
          {profile?.displayName || user?.email}
        </Text>

        <TouchableOpacity
          onPress={() => signOut(auth)}
          style={{ marginTop:20, backgroundColor:"#FF3B30", paddingVertical:12, paddingHorizontal:20, borderRadius:10 }}
          activeOpacity={0.85}
        >
          <Text style={{ color:"#fff", fontWeight:"700" }}>Cerrar sesión</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
