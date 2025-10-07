import DateTimePicker from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Alert, Button, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createEvent } from "../firebase";
import { scheduleEventNotifications } from "../utils/notifications";

export default function NewEventScreen({ route, navigation, profile }) {
  const initialDate = route?.params?.date || new Date().toISOString().slice(0,10);
  const [title, setTitle] = useState("");
  const [dt, setDt] = useState(new Date(`${initialDate}T12:00:00`));
  const [showDate, setShowDate] = useState(false);
  const [showTime, setShowTime] = useState(false);
  const [type, setType] = useState("cita_medica");
  const [remind1, setRemind1] = useState(true);
  const [remind2, setRemind2] = useState(true);

  async function onSave() {
    if (!title.trim()) return Alert.alert("Falta título");
    const dateISO = dt.toISOString();
    const remindDays = [...(remind1 ? [1] : []), ...(remind2 ? [2] : [])];

    try {
      await createEvent({ familyId: profile.familyId, title, dateISO, type, remindDays });
      await scheduleEventNotifications({ title, dateISO, remindDays });
      Alert.alert("Guardado", "Evento creado y recordatorios programados.");
      navigation.goBack();
    } catch (e) {
      Alert.alert("Error", e.message || "No se pudo guardar el evento");
    }
  }

  return (
    <SafeAreaView style={{ flex:1 }}>
      <KeyboardAvoidingView style={{ flex:1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding:16, paddingBottom:32 }}>
          <Text style={{ fontSize:18, fontWeight:"600" }}>Título</Text>
          <TextInput
            placeholder="Ej: Control pediatra"
            placeholderTextColor="#888"
            value={title}
            onChangeText={setTitle}
            style={{ borderWidth:1, borderRadius:8, padding:10, marginBottom:12, borderColor:"#ddd" }}
          />

          <Text style={{ fontSize:18, fontWeight:"600" }}>Fecha</Text>
          <Button title={dt.toLocaleDateString()} onPress={() => setShowDate(true)} />
          {showDate && (
            <DateTimePicker mode="date" value={dt} onChange={(e, d) => { setShowDate(false); if (d) setDt(d); }} />
          )}

          <View style={{ height:8 }} />
          <Text style={{ fontSize:18, fontWeight:"600" }}>Hora</Text>
          <Button title={dt.toLocaleTimeString()} onPress={() => setShowTime(true)} />
          {showTime && (
            <DateTimePicker mode="time" value={dt} onChange={(e, d) => { setShowTime(false); if (d) setDt(d); }} />
          )}

          <View style={{ height:8 }} />
          <Text style={{ fontSize:18, fontWeight:"600" }}>Tipo</Text>
          <TextInput
            placeholder="cita_medica / vacuna / nuestro_evento"
            placeholderTextColor="#888"
            value={type}
            onChangeText={setType}
            style={{ borderWidth:1, borderRadius:8, padding:10, marginBottom:12, borderColor:"#ddd" }}
          />

          <Text style={{ fontSize:18, fontWeight:"600" }}>Recordatorios</Text>
          <View style={{ flexDirection:"row", gap:12, justifyContent:"space-between", marginBottom:12 }}>
            <Button title={`1 día antes: ${remind1 ? "ON" : "OFF"}`} onPress={() => setRemind1(v => !v)} />
            <Button title={`2 días antes: ${remind2 ? "ON" : "OFF"}`} onPress={() => setRemind2(v => !v)} />
          </View>

          <Button title="Guardar evento" onPress={onSave} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
