import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

const TOUR_STEPS = [
  {
    icon: 'rocket',
    title: 'Welcome to Finance Tracker!',
    desc: "Let's take a quick tour so you can manage your money like a pro.",
  },
  {
    icon: 'card',
    title: 'Add Your Card',
    desc: 'Tap the "Add Card" button in the header to save your card details (number, holder, expiry, and limit). Your card appears as an animated blue gradient on Home and Balances.',
  },
  {
    icon: 'cash',
    title: 'Add Income First',
    desc: 'Open the + button at the bottom right and switch the toggle to INCOME. Pick a category and the period (Weekly / Monthly).',
  },
  {
    icon: 'remove-circle',
    title: 'Track Expenses',
    desc: 'Add expenses the same way. Each one is automatically deducted from your income first — and once your income hits ₹0, anything extra is charged to your card.',
  },
  {
    icon: 'calendar',
    title: 'Weekly vs Monthly',
    desc: 'Use the Weekly/Monthly tabs to see expenses by period. Monthly rolls up all weekly + monthly transactions for the current month.',
  },
  {
    icon: 'pie-chart',
    title: 'Visual Insights',
    desc: 'Open the Balances tab to see Income, Expense, and Balance summary cards, plus a glossy pie chart (Monthly) and bar chart (Weekly) of spending by category.',
  },
  {
    icon: 'swap-horizontal',
    title: 'Swipe Between Tabs',
    desc: 'Swipe left or right anywhere on the screen to move between Home, Balances, and Profile.',
  },
  {
    icon: 'trash',
    title: 'Delete a Transaction',
    desc: 'Swipe a transaction left or right to reveal the red delete button — tap it to remove the entry instantly.',
  },
  {
    icon: 'color-palette',
    title: 'Theme Color',
    desc: 'Head to Profile → Preview → Theme Color to recolor the entire app. Pick from 8 accents — your choice is saved.',
  },
  {
    icon: 'person-circle',
    title: 'Edit Your Profile',
    desc: 'In Profile, switch to the Edit tab to update your name, email, or password. Tap Save and you\'re done.',
  },
  {
    icon: 'trophy',
    title: "You're All Set!",
    desc: 'Start by adding your income, then track your spending. Stay consistent — small habits compound!',
  },
];

export default function AppTour({ visible, onComplete }) {
  const { theme } = useTheme();
  const [step, setStep] = useState(0);

  const finish = () => {
    setStep(0);
    onComplete?.();
  };

  const next = () => {
    if (step >= TOUR_STEPS.length - 1) finish();
    else setStep(step + 1);
  };

  if (!visible) return null;

  const s = TOUR_STEPS[step];
  const isFirst = step === 0;
  const isLast = step === TOUR_STEPS.length - 1;
  const progress = ((step + 1) / TOUR_STEPS.length) * 100;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={finish}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.accent }]}>
          <LinearGradient
            colors={[theme.accent, theme.accent2 || theme.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconCircle}
          >
            <Ionicons name={s.icon} size={28} color="#fff" />
          </LinearGradient>

          <Text style={[styles.stepLabel, { color: theme.subtext }]}>
            Step {step + 1} of {TOUR_STEPS.length}
          </Text>

          <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
            <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: theme.accent }]} />
          </View>

          <Text style={[styles.title, { color: theme.text }]}>{s.title}</Text>
          <Text style={[styles.desc, { color: theme.subtext }]}>{s.desc}</Text>

          <View style={styles.btnRow}>
            {!isLast && (
              <Pressable onPress={finish} style={[styles.skipBtn, { borderColor: theme.border }]}>
                <Text style={[styles.skipText, { color: theme.subtext }]}>Skip Tour</Text>
              </Pressable>
            )}
            <Pressable onPress={next} style={{ flex: 1 }}>
              <View style={[styles.nextBtn, { backgroundColor: theme.accent }]}>
                <Text style={styles.nextText}>
                  {isFirst ? 'Start Tour' : isLast ? 'Get Started!' : 'Next'}
                </Text>
                {!isLast && <Ionicons name="arrow-forward" size={16} color="#fff" />}
              </View>
            </Pressable>
          </View>

          <View style={styles.dots}>
            {TOUR_STEPS.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  { backgroundColor: theme.border },
                  i === step && [styles.dotActive, { backgroundColor: theme.accent }],
                  i < step && { backgroundColor: theme.accent + '88' },
                ]}
              />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center', alignItems: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 22, padding: 26,
    width: '100%', maxWidth: 380,
    alignItems: 'center',
    borderWidth: 1.5,
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 16,
  },
  iconCircle: {
    width: 60, height: 60, borderRadius: 30,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 14,
  },
  stepLabel: {
    fontSize: 11, fontWeight: '700',
    marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1,
  },
  progressBar: {
    width: '100%', height: 4, borderRadius: 2,
    marginBottom: 18, overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 2 },
  title: { fontSize: 19, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  desc: { fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: 22 },
  btnRow: { flexDirection: 'row', gap: 10, width: '100%' },
  skipBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 12,
    alignItems: 'center', borderWidth: 1,
  },
  skipText: { fontSize: 14, fontWeight: '700' },
  nextBtn: {
    flexDirection: 'row', paddingVertical: 12, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  nextText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  dots: { flexDirection: 'row', gap: 6, marginTop: 18 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 22 },
});
