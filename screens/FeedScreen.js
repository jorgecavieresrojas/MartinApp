import * as ImagePicker from "expo-image-picker";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView, Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createPost, listenPosts } from "../firebase";

export default function FeedScreen({ user, profile }) {
  const [posts, setPosts] = useState([]);
  const [text, setText] = useState("");
  const [image, setImage] = useState(null);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!profile?.familyId) return;
    const unsub = listenPosts(profile.familyId, setPosts);
    return () => unsub && unsub();
  }, [profile?.familyId]);

  async function pickImage() {
    const res = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 0.8,
      mediaTypes: ImagePicker.MediaTypeOptions.Images
    });
    if (!res.canceled) setImage(res.assets[0].uri);
  }

  async function onPublish() {
    if (!image) return Alert.alert("Falta imagen", "Selecciona una foto.");
    setPublishing(true);
    try {
      await createPost({
        familyId: profile.familyId,
        imageUri: image,
        text,
        authorName: profile.displayName || user.email
      });
      setText("");
      setImage(null);
    } catch (e) {
      Alert.alert("Error al publicar", e?.message || "Inténtalo nuevamente");
    } finally {
      setPublishing(false);
    }
  }

  const Header = useMemo(() => (
    <View style={{ padding: 12 }}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={pickImage}
        style={{ backgroundColor:"#0A84FF", paddingVertical:12, borderRadius:10, alignItems:"center", marginBottom:10 }}
      >
        <Text style={{ color:"#fff", fontWeight:"700" }}>{image ? "Cambiar foto" : "Elegir foto"}</Text>
      </TouchableOpacity>

      {image && (
        <Image source={{ uri: image }} style={{ width:"100%", aspectRatio:4/3, borderRadius:10, marginBottom:10 }} resizeMode="cover" />
      )}

      <TextInput
        placeholder="Comentario (opcional)"
        placeholderTextColor="#888"
        value={text}
        onChangeText={setText}
        style={{ borderWidth:1, borderColor:"#ddd", borderRadius:10, padding:12, marginBottom:10 }}
      />

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPublish}
        disabled={!image || publishing}
        style={{ backgroundColor: !image || publishing ? "#AEC6FF" : "#0A84FF", paddingVertical:12, borderRadius:10, alignItems:"center" }}
      >
        <Text style={{ color:"#fff", fontWeight:"700" }}>{publishing ? "Publicando…" : "Publicar"}</Text>
      </TouchableOpacity>
    </View>
  ), [image, text, publishing]);

  return (
    <SafeAreaView style={{ flex:1 }}>
      <KeyboardAvoidingView style={{ flex:1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={Header}
          contentContainerStyle={{ paddingBottom:24 }}
          renderItem={({ item }) => (
            <View style={{ marginHorizontal:12, marginBottom:12, borderWidth:1, borderColor:"#eee", borderRadius:12, overflow:"hidden" }}>
              <Image source={{ uri: item.imageUrl }} style={{ width:"100%", aspectRatio:4/3 }} resizeMode="cover" />
              <View style={{ padding:10 }}>
                <Text style={{ fontWeight:"600", marginBottom:4 }}>{item.authorName || "Familia"}</Text>
                {item.text ? <Text>{item.text}</Text> : null}
              </View>
            </View>
          )}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
