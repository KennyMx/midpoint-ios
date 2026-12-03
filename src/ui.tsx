import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const ink = '#171e2b';
const muted = '#535a67';
const paper = '#ffffff';
export const accent = '#2645ad';
const background = '#eaf0ff';

export function Screen({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View>
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            <Text style={styles.body}>{subtitle}</Text>
          </View>
          {children}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function Heading({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={styles.heading}>{children}</Text>;
}

export function Body({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput {...props} accessibilityLabel={label} style={styles.input} placeholderTextColor={muted} />
    </View>
  );
}

export function Action({ label, onPress, quiet = false, disabled = false }: {
  label: string; onPress: () => void; quiet?: boolean; disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, quiet && styles.quiet, (pressed || disabled) && styles.faded]}
    >
      <Text style={[styles.buttonText, quiet && styles.quietText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: background },
  content: { gap: 16, padding: 20, paddingBottom: 40, width: '100%', maxWidth: 640, alignSelf: 'center' },
  title: { color: ink, fontSize: 40, fontWeight: '800', letterSpacing: -2 },
  heading: { color: ink, fontSize: 20, fontWeight: '700' },
  body: { color: muted, fontSize: 16, lineHeight: 23 },
  card: { padding: 16, gap: 12, backgroundColor: paper, borderRadius: 18 },
  field: { gap: 5 },
  label: { color: ink, fontSize: 14, fontWeight: '600' },
  input: { color: ink, borderColor: '#7c8490', borderWidth: 1, padding: 12, fontSize: 16, borderRadius: 10 },
  button: { minHeight: 44, justifyContent: 'center', alignItems: 'center', backgroundColor: accent, padding: 10, borderRadius: 10 },
  quiet: { backgroundColor: background },
  faded: { opacity: 0.65 },
  buttonText: { textAlign: 'center', color: paper, fontSize: 16, fontWeight: '700' },
  quietText: { color: accent },
});
