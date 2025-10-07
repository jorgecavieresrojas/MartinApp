// CalendarScreen.js
import { useNavigation } from "@react-navigation/native";
import { useEffect, useMemo, useState } from "react";
import { Button, FlatList, Text, View } from "react-native";
import { Calendar } from "react-native-calendars";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { listenEventsByMonth } from "../firebase";

export default function CalendarScreen({ profile }) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const [selected, setSelected] = useState(new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(selected.slice(0, 7));
  const [events, setEvents] = useState([]);

  useEffect(() => {
    if (!profile?.familyId) return;
    const unsub = listenEventsByMonth(profile.familyId, month, setEvents);
    return () => unsub && unsub();
  }, [profile?.familyId, month]);

  const marked = useMemo(() => {
    const m = {};
    for (const e of events) {
      const d = (e.dateISO || "").slice(0, 10);
      if (d) m[d] = { marked: true, dotColor: "blue" };
    }
    if (selected) m[selected] = { ...(m[selected] || {}), selected: true, selectedColor: "black" };
    return m;
  }, [events, selected]);

  const dayEvents = useMemo(
    () =>
      events
        .filter((e) => (e.dateISO || "").startsWith(selected))
        .sort((a, b) => a.dateISO.localeCompare(b.dateISO)),
    [events, selected]
  );

  // Header que se “pega” arriba dentro del scroll
  const ListHeader = () => (
    <View>
      <Calendar
        style={{ borderBottomColor: "#eee", borderBottomWidth: 1, width: "100%" }}
        onDayPress={(d) => setSelected(d.dateString)}
        markedDates={marked}
        onMonthChange={(m) => setMonth(`${m.year}-${String(m.month).padStart(2, "0")}`)}
        initialDate={selected}
      />
      <View
        style={{
          paddingHorizontal: 12,
          paddingVertical: 10,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          backgroundColor: "white",
        }}
      >
        <Text style={{ fontWeight: "600" }}>Eventos {selected}</Text>
        <Button title="Nuevo evento" onPress={() => navigation.navigate("NewEvent", { date: selected })} />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <FlatList
        data={dayEvents}
        keyExtractor={(e) => e.id}
        ListHeaderComponent={ListHeader}
        stickyHeaderIndices={[0]}
        renderItem={({ item }) => (
          <View style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: "#eee", backgroundColor: "white" }}>
            <Text style={{ fontWeight: "600" }}>{item.title}</Text>
            <Text>{new Date(item.dateISO).toLocaleString()}</Text>
            <Text style={{ color: "gray" }}>{item.type}</Text>
          </View>
        )}
        // Importante: espacio inferior según safe area para que nada quede tapado
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        // Mejor comportamiento con toques/teclado y listas cortas
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}
