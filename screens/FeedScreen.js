import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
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
  const [imageB64, setImageB64] = useState(null);
  const [imageMime, setImageMime] = useState(null);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!profile?.familyId) return;
    const unsub = listenPosts(profile.familyId, setPosts);
    return () => unsub && unsub();
  }, [profile?.familyId]);

  async function pickImage() {
    const res = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 0.85,
      mediaTypes: "images",
      base64: true
    });
    if (!res.canceled) {
      const a = res.assets?.[0];
      setImage(a?.uri || null);
      setImageB64(a?.base64 || null);
      setImageMime(a?.mimeType || (a?.type === 'image' ? 'image/jpeg' : null));
    } else {
      setImage(null);
      setImageB64(null);
      setImageMime(null);
    }
  }

  async function onPublish() {
    if (!image) return Alert.alert("Falta imagen", "Selecciona una foto.");
    setPublishing(true);
    try {
      await createPost({
        familyId: profile.familyId,
        imageUri: image,
        imageBase64: imageB64,
        mimeType: imageMime,
        text,
        authorName: profile.displayName || user.email
      });
      setText("");
      setImage(null);
      setImageB64(null);
      setImageMime(null);
    } catch (e) {
      Alert.alert("Error al publicar", e?.message || "Inténtalo nuevamente");
    } finally {
      setPublishing(false);
    }
  }

  const Header = useMemo(() => (
    <View style={styles.headerContainer}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={pickImage}
        disabled={publishing}
        style={[styles.primaryButton, publishing && styles.primaryButtonDisabled]}
      >
        <Text style={styles.primaryButtonText}>{image ? "Cambiar foto" : "Elegir foto"}</Text>
      </TouchableOpacity>

      {image ? (
        <Image
          source={{ uri: image }}
          style={styles.previewImage}
          resizeMode="cover"
        />
      ) : null}

      <TextInput
        placeholder="Cuenta algo sobre este momento (opcional)"
        placeholderTextColor="#888"
        value={text}
        onChangeText={setText}
        multiline
        textAlignVertical="top"
        style={styles.captionInput}
      />

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPublish}
        disabled={!image || publishing}
        style={[styles.primaryButton, (!image || publishing) && styles.primaryButtonDisabled]}
      >
        <Text style={styles.primaryButtonText}>{publishing ? "Publicando..." : "Publicar"}</Text>
      </TouchableOpacity>
    </View>
  ), [image, publishing, text]);

  const renderItem = useCallback(({ item }) => (
    <PostCard post={item} />
  ), []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={Header}
          ListEmptyComponent={
            <View style={styles.emptyStateContainer}>
              <Text style={styles.emptyStateTitle}>Cuéntale algo a la familia</Text>
              <Text style={styles.emptyStateBody}>
                Aquí aparecerán las fotos, videos y recuerdos que vayas guardando. Empieza creando la primera publicación.
              </Text>
            </View>
          }
          contentContainerStyle={styles.listContent}
          renderItem={renderItem}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PostCard({ post }) {
  const [aspectRatio, setAspectRatio] = useState(4 / 3);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    if (!post?.imageUrl) return;
    Image.getSize(
      post.imageUrl,
      (width, height) => {
        if (width && height) setAspectRatio(width / height);
      },
      () => setAspectRatio(4 / 3)
    );
  }, [post?.imageUrl]);

  const timestampLabel = useMemo(() => formatTimestamp(post?.createdAt), [post?.createdAt]);

  return (
    <View style={styles.card}>
      {post?.imageUrl ? (
        <View style={[styles.cardMediaWrapper, { aspectRatio }]}>
          {!imageLoaded && (
            <View style={styles.cardMediaLoader}>
              <ActivityIndicator color="#0A84FF" />
            </View>
          )}
          <Image
            source={{ uri: post.imageUrl }}
            style={styles.cardMedia}
            resizeMode="cover"
            onLoadEnd={() => setImageLoaded(true)}
          />
        </View>
      ) : null}
      <View style={styles.cardBody}>
        <Text style={styles.cardAuthor}>{post.authorName || "Familia"}</Text>
        {timestampLabel ? <Text style={styles.cardTimestamp}>{timestampLabel}</Text> : null}
        {post.text ? <Text style={styles.cardText}>{post.text}</Text> : null}
      </View>
    </View>
  );
}

function formatTimestamp(timestamp) {
  if (!timestamp) return "";
  let date;
  if (typeof timestamp?.toDate === "function") {
    date = timestamp.toDate();
  } else if (typeof timestamp === "number") {
    date = new Date(timestamp);
  } else if (typeof timestamp === "string") {
    const parsed = Date.parse(timestamp);
    if (!Number.isNaN(parsed)) date = new Date(parsed);
  }
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F8F9FB"
  },
  keyboardView: {
    flex: 1
  },
  listContent: {
    paddingBottom: 24
  },
  headerContainer: {
    padding: 12
  },
  primaryButton: {
    backgroundColor: "#0A84FF",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10
  },
  primaryButtonDisabled: {
    backgroundColor: "#AEC6FF"
  },
  primaryButtonText: {
    color: "#fff",
    fontWeight: "700"
  },
  previewImage: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 10,
    marginBottom: 10
  },
  captionInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    minHeight: 80,
    lineHeight: 20
  },
  emptyStateContainer: {
    paddingHorizontal: 24,
    paddingVertical: 48,
    alignItems: "center"
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8
  },
  emptyStateBody: {
    textAlign: "center",
    color: "#666"
  },
  card: {
    marginHorizontal: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2
  },
  cardMediaWrapper: {
    width: "100%",
    backgroundColor: "#F2F2F7",
    position: "relative"
  },
  cardMediaLoader: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center"
  },
  cardMedia: {
    width: "100%",
    height: "100%"
  },
  cardBody: {
    padding: 12
  },
  cardAuthor: {
    fontWeight: "600",
    marginBottom: 2
  },
  cardTimestamp: {
    color: "#8E8E93",
    fontSize: 12,
    marginBottom: 8
  },
  cardText: {
    fontSize: 15,
    lineHeight: 20
  }
});
