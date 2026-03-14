import { useState } from 'react';
import {
  View, Text, TouchableOpacity, Modal,
  StyleSheet, FlatList, Platform, ActionSheetIOS,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius, font } from '@/lib/theme';

interface Option { value: string; label: string }
interface Props {
  options: Option[];
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}

export function Select({ options, value, onChange, placeholder = 'Select...' }: Props) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  function handlePress() {
    if (Platform.OS === 'ios') {
      // Use native action sheet — works inside any Modal, no nesting issue
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', ...options.map((o) => o.label)],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 0) return; // cancelled
          onChange(options[buttonIndex - 1].value);
        }
      );
    } else {
      setOpen(true);
    }
  }

  return (
    <>
      <TouchableOpacity style={styles.trigger} onPress={handlePress}>
        <Text style={[styles.triggerText, !selected && { color: colors.textMuted }]}>
          {selected?.label ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
      </TouchableOpacity>

      {/* Android-only fallback modal */}
      {Platform.OS !== 'ios' && (
        <Modal visible={open} transparent animationType="fade">
          <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setOpen(false)}>
            <View style={styles.sheet}>
              <FlatList
                data={options}
                keyExtractor={(i) => i.value}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.option, item.value === value && styles.optionActive]}
                    onPress={() => { onChange(item.value); setOpen(false); }}
                  >
                    <Text style={[styles.optionText, item.value === value && { color: colors.primary, fontWeight: '700' }]}>
                      {item.label}
                    </Text>
                    {item.value === value && (
                      <Ionicons name="checkmark" size={16} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                )}
              />
            </View>
          </TouchableOpacity>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    padding: 12, backgroundColor: colors.surface,
  },
  triggerText: { fontSize: font.base, color: colors.text },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    paddingBottom: 40, maxHeight: 320,
  },
  option: {
    paddingHorizontal: spacing.lg, paddingVertical: 14,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  optionActive: { backgroundColor: '#eef2ff' },
  optionText: { fontSize: font.base, color: colors.text },
});
