import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Switch, Alert, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useFinance } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';
import SwipeTabs from '../components/SwipeTabs';
import GlossyLogo from '../components/GlossyLogo';
import HistoryModal from '../components/HistoryModal';

export default function ProfileScreen() {
  const { theme, mode, toggle, setAccent } = useTheme();
  const ACCENTS = [
    '#3BA8D4', // sky blue
    '#0E5C82', // deep blue
    '#7C4DFF', // purple
    '#9C27B0', // violet
    '#E91E63', // pink
    '#F06292', // rose
    '#FF3B5C', // red
    '#FF6B35', // orange
    '#FF9800', // amber
    '#FFCA28', // yellow
    '#26A69A', // teal
    '#00BCD4', // cyan
    '#66BB6A', // green
    '#1FA86A', // emerald
    '#5C6BC0', // indigo
    '#795548', // brown
  ];
  const { transactions, stats, clearAll } = useFinance();
  const { user, signOut, updateUser } = useAuth();
  const [tab, setTab] = useState('Preview');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [editName, setEditName] = useState(user?.fullName || '');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [editPwd, setEditPwd] = useState(user?.password || '');
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    setEditName(user?.fullName || '');
    setEditEmail(user?.email || '');
    setEditPwd(user?.password || '');
  }, [user]);

  const handleSave = async () => {
    if (!editName.trim()) return Alert.alert('Error', 'Name cannot be empty');
    if (!/^\S+@\S+\.\S+$/.test(editEmail)) return Alert.alert('Error', 'Enter a valid email');
    if (!editPwd || editPwd.length < 4) return Alert.alert('Error', 'Password must be at least 4 characters');
    await updateUser({ fullName: editName.trim(), email: editEmail.trim(), password: editPwd });
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  };
  const initial = (user?.fullName || 'U').trim().charAt(0).toUpperCase();
  const firstName = (user?.fullName || 'User').split(' ')[0];

  const confirmClear = () => {
    Alert.alert('Clear all data?', 'This will delete every transaction. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete all', style: 'destructive', onPress: clearAll },
    ]);
  };

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  return (
    <SwipeTabs name="Profile"><SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
        <View style={[styles.topBar, { backgroundColor: theme.card, borderColor: theme.accent }]}>
          <View style={styles.brandRow}>
            <GlossyLogo size={38} icon="bar-chart" />
            <Text style={[styles.brand, { color: theme.text, marginLeft: 12 }]}>Finance</Text>
          </View>
          <View style={[styles.greetPill, { backgroundColor: theme.accent }]}>
            <Text style={styles.greetText}>Hey, {firstName}</Text>
          </View>
        </View>

        <View style={[styles.segment, { backgroundColor: theme.card, borderColor: theme.border, marginTop: 18 }]}>
          {['Preview', 'Edit'].map((f) => {
            const active = tab === f;
            const icon = f === 'Preview' ? 'eye-outline' : 'create-outline';
            return (
              <Pressable key={f} onPress={() => setTab(f)} style={{ flex: 1 }}>
                <View style={[styles.segmentBtn, active && [styles.segmentBtnActive, { backgroundColor: theme.accent, shadowColor: theme.accent }]]}>
                  {active && <View style={styles.segmentGloss} pointerEvents="none" />}
                  <Ionicons name={icon} size={15} color={active ? '#fff' : theme.subtext} style={{ marginRight: 6 }} />
                  <Text style={active ? styles.segmentActive : [styles.segmentInactive, { color: theme.subtext }]}>{f}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {tab === 'Preview' ? (
          <View style={{ marginTop: 26, gap: 18 }}>
            <Text style={[styles.line, { color: theme.text }]}>
              Name: <Text style={styles.lineValue}>{user?.fullName || '—'}</Text>
            </Text>
            <Text style={[styles.line, { color: theme.text }]}>
              Email: <Text style={styles.lineValue}>{user?.email || '—'}</Text>
            </Text>
            <Text style={[styles.line, { color: theme.text }]}>
              Total spendings: <Text style={styles.lineValue}>{fmt(stats.expense)}</Text>
            </Text>
            <Text style={[styles.line, { color: theme.text }]}>
              Balance: <Text style={styles.lineValue}>{fmt(stats.balance)}</Text>
            </Text>
            <Text style={[styles.line, { color: theme.text }]}>
              Transactions: <Text style={styles.lineValue}>{transactions.length}</Text>
            </Text>
          </View>
        ) : (
          <View style={{ marginTop: 24 }}>
            <Text style={[styles.fieldLabel, { color: theme.subtext }]}>FULL NAME</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter your full name"
              placeholderTextColor={theme.subtext}
              style={[styles.fieldInput, { color: theme.text, backgroundColor: theme.card, borderColor: theme.border }]}
            />
            <Text style={[styles.fieldLabel, { color: theme.subtext }]}>EMAIL</Text>
            <TextInput
              value={editEmail}
              onChangeText={setEditEmail}
              placeholder="Enter your email"
              placeholderTextColor={theme.subtext}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[styles.fieldInput, { color: theme.text, backgroundColor: theme.card, borderColor: theme.border }]}
            />
            <Text style={[styles.fieldLabel, { color: theme.subtext }]}>PASSWORD</Text>
            <TextInput
              value={editPwd}
              onChangeText={setEditPwd}
              placeholder="Update your password"
              placeholderTextColor={theme.subtext}
              secureTextEntry
              style={[styles.fieldInput, { color: theme.text, backgroundColor: theme.card, borderColor: theme.border }]}
            />
            <Pressable onPress={handleSave} style={({ pressed }) => [styles.saveBtn, { backgroundColor: theme.accent, shadowColor: theme.accent, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
              <Ionicons name="checkmark" size={16} color="#fff" />
              <Text style={styles.saveBtnText}>{savedFlash ? 'Saved!' : 'Save'}</Text>
            </Pressable>
          </View>
        )}

        {tab === 'Preview' && (
          <>
            <Text style={[styles.section, { color: theme.subtext }]}>THEME COLOR</Text>
            <View style={[styles.themeCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.themeHint, { color: theme.subtext }]}>
                Tap a color to change the app accent
              </Text>
              <View style={styles.swatchRow}>
                {ACCENTS.map((c) => {
                  const active = theme.accent === c;
                  return (
                    <Pressable key={c} onPress={() => setAccent(c)}>
                      <View style={[styles.swatch, { backgroundColor: c, borderColor: active ? '#fff' : 'transparent' }]}>
                        {active && <Ionicons name="checkmark" size={16} color="#fff" />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Text style={[styles.section, { color: theme.subtext }]}>PREFERENCES</Text>

            <View style={[styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={[styles.rowIcon, { backgroundColor: theme.accent + '22' }]}>
                <Ionicons name={mode === 'dark' ? 'moon' : 'sunny'} size={20} color={theme.accent} />
              </View>
              <Text style={[styles.rowLabel, { color: theme.text }]}>Dark Mode</Text>
              <Switch
                value={mode === 'dark'}
                onValueChange={toggle}
                thumbColor="#fff"
                trackColor={{ true: theme.accent, false: '#888' }}
              />
            </View>

            <Pressable onPress={() => setHistoryOpen(true)}>
              <View style={[styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={[styles.rowIcon, { backgroundColor: theme.accent + '22' }]}>
                  <Ionicons name="time" size={20} color={theme.accent} />
                </View>
                <Text style={[styles.rowLabel, { color: theme.text }]}>Show History</Text>
                <Ionicons name="chevron-forward" size={18} color={theme.subtext} />
              </View>
            </Pressable>

            <Pressable onPress={confirmClear}>
              <View style={[styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={[styles.rowIcon, { backgroundColor: theme.expense + '22' }]}>
                  <Ionicons name="trash" size={20} color={theme.expense} />
                </View>
                <Text style={[styles.rowLabel, { color: theme.expense }]}>Clear all data</Text>
                <Ionicons name="chevron-forward" size={18} color={theme.subtext} />
              </View>
            </Pressable>

            <View style={{ alignItems: 'center', marginTop: 12 }}>
              <Pressable onPress={signOut} style={({ pressed }) => [styles.logoutBtn, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
                <Text style={styles.logoutText}>Logout</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
      <HistoryModal visible={historyOpen} onClose={() => setHistoryOpen(false)} />
    </SafeAreaView></SwipeTabs>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, borderWidth: 1,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  logo: {
    width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFFFFF', marginRight: 12,
  },
  logoText: { fontSize: 18, fontWeight: '900', color: '#0E0E14' },
  brand: { fontSize: 16, fontWeight: '700' },
  iconRow: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute', top: -2, right: -2, minWidth: 16, height: 16, borderRadius: 8,
    backgroundColor: '#FF3B5C', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  greetPill: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
    backgroundColor: '#3BA8D4',
  },
  greetText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  userRow: {
    flexDirection: 'row', alignItems: 'center',
    padding: 14, borderRadius: 18, borderWidth: 1, marginTop: 18,
  },
  userName: { fontSize: 16, fontWeight: '800' },
  segment: {
    flexDirection: 'row', borderRadius: 999, padding: 5, borderWidth: 1, marginTop: 18,
    alignSelf: 'stretch',
  },
  segmentBtn: {
    paddingVertical: 12, borderRadius: 999,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#3BA8D4',
    borderRadius: 999,
    shadowColor: '#3BA8D4', shadowOpacity: 0.55, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  segmentGloss: {
    position: 'absolute', top: 1, left: 8, right: 8, height: '50%',
    borderTopLeftRadius: 999, borderTopRightRadius: 999,
    borderBottomLeftRadius: 999, borderBottomRightRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.32)',
  },
  segmentActive: { color: '#FFFFFF', fontWeight: '800' },
  segmentInactive: { fontWeight: '600' },
  fieldLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1, marginTop: 16, marginBottom: 8 },
  fieldInput: {
    borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, outlineStyle: 'none',
  },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#3BA8D4', borderRadius: 999,
    paddingHorizontal: 18, paddingVertical: 11,
    alignSelf: 'flex-end', marginTop: 18,
    shadowColor: '#3BA8D4', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  saveBtnText: { color: '#fff', fontWeight: '800', fontSize: 13, marginLeft: 6 },
  logoutBtn: {
    paddingHorizontal: 36, paddingVertical: 12, borderRadius: 999,
    borderWidth: 2, borderColor: '#FF3B5C', backgroundColor: 'transparent',
  },
  logoutText: { color: '#FF3B5C', fontWeight: '800', fontSize: 14, letterSpacing: 0.5 },
  themeCard: { padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 6 },
  themeHint: { fontSize: 12, marginBottom: 12 },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  swatch: {
    width: 36, height: 36, borderRadius: 18, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  line: { fontSize: 15, fontWeight: '500' },
  lineValue: { fontWeight: '800' },
  section: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginTop: 30, marginBottom: 12 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 10,
  },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
});
