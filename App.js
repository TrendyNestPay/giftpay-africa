import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Modal, Image, Switch, SafeAreaView, Alert, Platform, StatusBar as RNStatusBar } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';

/* ---------------- DEMO DATA (simulated; replace with backend/APIs) ---------------- */
const CARD_BASE = { Amazon: .72, Apple: .70, Steam: .68, 'Google Play': .66, 'Razer Gold': .64, eBay: .62, Sephora: .60, Nike: .58, Walmart: .61, PlayStation: .67, Xbox: .65, Netflix: .55 };
const CUR = { NGN: { fx: 1500, s: '₦' }, KES: { fx: 129, s: 'KSh ' }, GHS: { fx: 15.5, s: 'GH₵' }, ZAR: { fx: 18.2, s: 'R' }, USD: { fx: 1, s: '$' }, USDT: { fx: 1, s: '₮' } };
const PRICE_BASE = { BTC: 97000, ETH: 3600, USDT: 1, BNB: 700, SOL: 220, XRP: 2.3, DOGE: 0.35 };
const DEF = {
  wallets: { NGN: 250000, KES: 0, GHS: 0, ZAR: 0, USD: 120, USDT: 50 },
  crypto: { BTC: 0.002, ETH: 0.05, USDT: 0, BNB: 0, SOL: 0, XRP: 0, DOGE: 0 },
  trades: [], tx: [{ t: 'Deposit', a: '+₦250,000', d: 'Welcome' }],
  bene: [{ n: 'Ada Obi', b: 'GTBank 0123456789' }, { n: 'Kofi Mensah', b: 'MTN MoMo 0244000000' }],
  ref: { code: 'GIFT' + Math.random().toString(36).slice(2, 6).toUpperCase(), earn: 0, count: 0 },
  sec: { kyc: false, bvn: false, face: false, finger: true, twofa: false },
  notif: { trades: true, rates: true, promos: true }, dark: true, lang: 'English',
};
const LIGHT = { bg: '#f4f6fb', card: '#ffffff', text: '#0f172a', mute: '#64748b', line: '#e2e8f0' };
const DARK = { bg: '#0b1220', card: '#131c2e', text: '#e8edf7', mute: '#8a98b3', line: '#22304a' };
const BRAND = '#10b981', BAD = '#ef4444', WARN = '#f59e0b';
const usd = n => '$' + n.toLocaleString(undefined, { maximumFractionDigits: 2 });
const fmt = (c, n) => CUR[c].s + n.toLocaleString(undefined, { maximumFractionDigits: 2 });
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------------- UI PRIMITIVES ---------------- */
const Card = ({ th, children, style }) => <View style={[{ backgroundColor: th.card, borderColor: th.line, borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 12 }, style]}>{children}</View>;
const T = ({ th, children, style, mute, bold }) => <Text style={[{ color: mute ? th.mute : th.text, fontSize: mute ? 12 : 14, fontWeight: bold ? '700' : '400' }, style]}>{children}</Text>;
const H = ({ th, children }) => <Text style={{ color: th.text, fontSize: 16, fontWeight: '700', marginTop: 8, marginBottom: 10 }}>{children}</Text>;
const Btn = ({ th, title, onPress, primary, danger, style }) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.8}
    style={[{ padding: primary ? 16 : 11, borderRadius: 12, alignItems: 'center', backgroundColor: danger ? BAD : primary ? BRAND : th.card, borderWidth: primary || danger ? 0 : 1, borderColor: th.line, marginBottom: 10 }, style]}>
    <Text style={{ color: primary || danger ? '#fff' : th.text, fontWeight: '700', fontSize: primary ? 16 : 13 }}>{title}</Text>
  </TouchableOpacity>
);
const Inp = ({ th, label, ...p }) => (
  <View style={{ marginBottom: 10 }}>
    {label ? <T th={th} mute>{label}</T> : null}
    <TextInput placeholderTextColor={th.mute} style={{ backgroundColor: th.bg, color: th.text, borderColor: th.line, borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15, marginTop: 4 }} {...p} />
  </View>
);
const Chips = ({ th, options, value, onChange, label }) => (
  <View style={{ marginBottom: 10 }}>
    {label ? <T th={th} mute>{label}</T> : null}
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
      {options.map(o => (
        <TouchableOpacity key={o} onPress={() => onChange(o)} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 99, marginRight: 8, backgroundColor: o === value ? BRAND : th.card, borderWidth: 1, borderColor: o === value ? BRAND : th.line }}>
          <Text style={{ color: o === value ? '#fff' : th.text, fontWeight: '600', fontSize: 13 }}>{o}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
);
const Item = ({ th, left, sub, right, rightColor, onPress }) => (
  <TouchableOpacity disabled={!onPress} onPress={onPress} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: th.line }}>
    <View style={{ flex: 1 }}><T th={th}>{left}</T>{sub ? <T th={th} mute>{sub}</T> : null}</View>
    {right != null ? <T th={th} bold style={rightColor ? { color: rightColor } : null}>{right}</T> : null}
  </TouchableOpacity>
);
const Hero = ({ children }) => <View style={{ backgroundColor: '#0e9f78', borderRadius: 16, padding: 16, marginBottom: 12 }}>{children}</View>;

/* ---------------- SCREENS ---------------- */
function Converter({ th, prices }) {
  const [amt, setAmt] = useState('1'); const [from, setFrom] = useState('BTC'); const [to, setTo] = useState('USD');
  const u = (parseFloat(amt) || 0) * prices[from];
  const r = prices[to] !== undefined ? u / prices[to] : u * CUR[to].fx;
  return (
    <Card th={th}>
      <Inp th={th} label="Amount" keyboardType="decimal-pad" value={amt} onChangeText={setAmt} />
      <Chips th={th} label="From" options={Object.keys(PRICE_BASE)} value={from} onChange={setFrom} />
      <Chips th={th} label="To" options={[...Object.keys(PRICE_BASE), 'NGN', 'KES', 'GHS', 'ZAR', 'USD']} value={to} onChange={setTo} />
      <T th={th} bold style={{ fontSize: 20 }}>{r.toLocaleString(undefined, { maximumFractionDigits: 6 })} {to}</T>
    </Card>
  );
}
const WalletRows = ({ th, S }) => Object.entries(S.wallets).map(([c, v]) => <Item key={c} th={th} left={`${c} Wallet`} right={fmt(c, v)} />);
const CryptoRows = ({ th, S, prices }) => Object.entries(prices).map(([k, p]) => {
  const ch = (p / PRICE_BASE[k] - 1) * 100;
  return <Item key={k} th={th} left={k} sub={`Held: ${S.crypto[k]}`} right={`${usd(p)}  ${ch >= 0 ? '▲' : '▼'}${Math.abs(ch).toFixed(2)}%`} rightColor={ch >= 0 ? BRAND : BAD} />;
});
const TxRows = ({ th, S, n = 5, filter }) => {
  const l = S.tx.filter(x => !filter || filter.test(x.t)).slice(0, n);
  return l.length ? l.map((x, i) => <Item key={i} th={th} left={x.t} sub={x.d} right={x.a} />) : <T th={th} mute>Nothing yet</T>;
};

function Home({ c }) {
  const { th, S, prices, rates, setTab, setCardsTab, setCryptoTab, openSheet } = c;
  const totalUSD = Object.entries(S.wallets).reduce((a, [k, v]) => a + v / CUR[k].fx, 0);
  const port = Object.entries(S.crypto).reduce((a, [k, v]) => a + v * prices[k], 0);
  return (
    <View>
      <Hero><T th={th} style={{ color: '#d1fae5' }}>Total Balance</T>
        <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800', marginVertical: 4 }}>{fmt('NGN', totalUSD * CUR.NGN.fx)}</Text>
        <Text style={{ color: '#d1fae5', fontSize: 12 }}>≈ {usd(totalUSD)} · Portfolio {usd(port)}</Text></Hero>
      <Btn th={th} primary title="🎁  SELL GIFT CARD" onPress={() => { setCardsTab('Sell'); setTab('cards'); }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {[['↔️ Transfer', () => setTab('transfer')], ['🔄 Convert', () => { setCryptoTab('Convert'); setTab('crypto'); }], ['⬇️ Deposit', () => openSheet('deposit')], ['⬆️ Withdraw', () => openSheet('withdraw')]].map(([t, f]) =>
          <Btn key={t} th={th} title={t} onPress={f} style={{ flex: 1, marginHorizontal: 3, paddingHorizontal: 2 }} />)}
      </View>
      <H th={th}>Live Gift Card Rates</H>
      <Card th={th}>{Object.entries(rates).slice(0, 5).map(([k, v]) => <Item key={k} th={th} left={k} right={Math.round(v * 100) + '%'} rightColor={BRAND} />)}
        <Btn th={th} title="See all rates" onPress={() => { setCardsTab('Rates'); setTab('cards'); }} style={{ marginTop: 8, marginBottom: 0 }} /></Card>
      <H th={th}>Crypto Converter</H><Converter th={th} prices={prices} />
      <H th={th}>Wallet Balances</H><Card th={th}><WalletRows th={th} S={S} /></Card>
      <H th={th}>Recent Transactions</H><Card th={th}><TxRows th={th} S={S} /></Card>
      <H th={th}>Referral Earnings</H><Card th={th}><Item th={th} left={`Code ${S.ref.code}`} right={usd(S.ref.earn)} rightColor={BRAND} /></Card>
    </View>
  );
}

function SellForm({ c }) {
  const { th, S, mut, rates, toast, setCardsTab, setTrTab } = c;
  const [card, setCard] = useState('Amazon'); const [amt, setAmt] = useState('100'); const [w, setW] = useState('NGN'); const [code, setCode] = useState(''); const [imgs, setImgs] = useState([]);
  const a = parseFloat(amt) || 0, payUSD = a * rates[card], pay = payUSD * CUR[w].fx;
  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ allowsMultipleSelection: true, quality: 0.7 });
    if (!r.canceled) setImgs(r.assets.map(x => x.uri));
  };
  const submit = () => {
    if (!(a > 0)) return toast('Enter amount');
    if (!imgs.length && !code) return toast('Upload card image or enter code');
    const id = Date.now();
    mut(n => { n.trades.unshift({ id, card, amt: a, pay: fmt(w, pay), time: new Date().toLocaleString(), done: false }); });
    toast('Trade submitted — verifying…'); setTrTab('Pending'); setCardsTab('History');
    setTimeout(() => { mut(n => { const t = n.trades.find(x => x.id === id); if (t) { t.done = true; n.wallets[w] += pay; n.tx.unshift({ t: 'Gift Card Sale', a: '+' + fmt(w, pay), d: `${card} ${usd(a)}` }); } }); toast('✅ ' + fmt(w, pay) + ' credited'); }, 6000);
  };
  return (
    <Card th={th}>
      <Chips th={th} label="Gift card" options={Object.keys(CARD_BASE)} value={card} onChange={setCard} />
      <Inp th={th} label="Card value (USD)" keyboardType="decimal-pad" value={amt} onChangeText={setAmt} />
      <Chips th={th} label="Payout wallet" options={Object.keys(S.wallets)} value={w} onChange={setW} />
      <Inp th={th} label="Card code (optional)" value={code} onChangeText={setCode} placeholder="XXXX-XXXX-XXXX" />
      <Btn th={th} title={`📷 Upload card images (${imgs.length})`} onPress={pick} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>{imgs.map(u => <Image key={u} source={{ uri: u }} style={{ width: 60, height: 60, borderRadius: 8, marginRight: 6, marginBottom: 6 }} />)}</View>
      <Hero><Text style={{ color: '#d1fae5', fontSize: 12 }}>You receive</Text><Text style={{ color: '#fff', fontSize: 26, fontWeight: '800' }}>{fmt(w, pay)}</Text>
        <Text style={{ color: '#d1fae5', fontSize: 12 }}>{Math.round(rates[card] * 100)}% of {usd(a)}</Text></Hero>
      <Btn th={th} primary title="Submit Trade · Instant Payout" onPress={submit} />
    </Card>
  );
}
function BuyForm({ c }) {
  const { th, S, mut, toast } = c;
  const [card, setCard] = useState('Amazon'); const [amt, setAmt] = useState('25'); const [w, setW] = useState('USD');
  const buy = () => { const a = parseFloat(amt) || 0, cost = a * 1.05 * CUR[w].fx; if (!(a > 0) || S.wallets[w] < cost) return toast('Insufficient balance');
    mut(n => { n.wallets[w] -= cost; n.tx.unshift({ t: 'Gift Card Purchase', a: '-' + fmt(w, cost), d: `${card} ${usd(a)}` }); }); toast('Card purchased — code sent to your email'); };
  return <Card th={th}><Chips th={th} label="Gift card" options={Object.keys(CARD_BASE)} value={card} onChange={setCard} />
    <Inp th={th} label="Value (USD)" keyboardType="decimal-pad" value={amt} onChangeText={setAmt} />
    <Chips th={th} label="Pay from" options={Object.keys(S.wallets)} value={w} onChange={setW} /><Btn th={th} primary title="Buy Gift Card" onPress={buy} /></Card>;
}
function Cards({ c }) {
  const { th, S, rates, cardsTab, setCardsTab, trTab, setTrTab } = c;
  const trades = S.trades.filter(t => trTab === 'All' || (trTab === 'Pending') === !t.done);
  return (
    <View>
      <Chips th={th} options={['Sell', 'Buy', 'Rates', 'History']} value={cardsTab} onChange={setCardsTab} />
      {cardsTab === 'Sell' && <SellForm c={c} />}
      {cardsTab === 'Buy' && <BuyForm c={c} />}
      {cardsTab === 'Rates' && <Card th={th}>{Object.entries(rates).sort((a, b) => b[1] - a[1]).map(([k, v], i) => <Item key={k} th={th} left={(i < 3 ? '🔥 ' : '') + k} right={Math.round(v * 100) + '%'} rightColor={BRAND} />)}</Card>}
      {cardsTab === 'History' && <View><Chips th={th} options={['Pending', 'Completed', 'All']} value={trTab} onChange={setTrTab} />
        <Card th={th}>{trades.length ? trades.map(t => <Item key={t.id} th={th} left={`${t.card} ${usd(t.amt)}`} sub={t.time} right={`${t.done ? '✅' : '⏳'} ${t.pay}`} />) : <T th={th} mute>No trades</T>}</Card></View>}
    </View>
  );
}

function Transfer({ c }) {
  const { th, S, mut, toast } = c;
  const [mode, setMode] = useState('Wallet'); const [w, setW] = useState('NGN'); const [to, setTo] = useState(''); const [amt, setAmt] = useState(''); const [prov, setProv] = useState('');
  const provs = mode === 'Bank' ? ['GTBank', 'Access', 'Zenith', 'Equity (KE)', 'Absa (ZA)', 'GCB (GH)'] : ['M-Pesa', 'MTN MoMo', 'Airtel Money', 'Vodafone Cash'];
  const send = () => { const a = parseFloat(amt) || 0; if (!to || !(a > 0)) return toast('Fill all fields'); if (a > S.wallets[w]) return toast('Insufficient balance');
    mut(n => { n.wallets[w] -= a; n.tx.unshift({ t: mode + ' Transfer', a: '-' + fmt(w, a), d: to }); }); toast('✅ Transfer sent'); setAmt(''); setTo(''); };
  return (
    <View>
      <Chips th={th} options={['Wallet', 'Bank', 'Mobile Money', 'QR', 'History']} value={mode} onChange={setMode} />
      {mode === 'History' && <Card th={th}><TxRows th={th} S={S} n={30} filter={/Transfer/} /></Card>}
      {mode === 'QR' && <Card th={th}><Text style={{ fontSize: 80, textAlign: 'center', color: th.text }}>▦</Text><T th={th} style={{ textAlign: 'center' }}>Your code: {S.ref.code}</T><T th={th} mute style={{ textAlign: 'center', marginTop: 8 }}>QR scanning/generation: add expo-camera and react-native-qrcode-svg.</T></Card>}
      {['Wallet', 'Bank', 'Mobile Money'].includes(mode) && <View>
        <Card th={th}>
          <Chips th={th} label="From wallet" options={Object.keys(S.wallets)} value={w} onChange={setW} />
          {mode !== 'Wallet' && <Chips th={th} label={mode === 'Bank' ? 'Bank' : 'Provider'} options={provs} value={prov} onChange={setProv} />}
          <Inp th={th} label="Recipient" value={to} onChangeText={setTo} placeholder={mode === 'Wallet' ? 'GiftPay username / code' : mode === 'Bank' ? 'Account number' : 'Mobile number'} />
          <Inp th={th} label="Amount" keyboardType="decimal-pad" value={amt} onChangeText={setAmt} />
          <Btn th={th} primary title="Send" onPress={send} />
        </Card>
        <H th={th}>Saved Beneficiaries</H>
        <Card th={th}>{S.bene.map((b, i) => <Item key={i} th={th} left={b.n} sub={b.b} right="›" onPress={() => setTo(b.b)} />)}
          <Btn th={th} title="+ Add beneficiary" onPress={() => Alert.prompt ? Alert.prompt('New beneficiary', 'Format: Name, Account', t => { const [n, b] = t.split(','); if (n && b) mut(s => { s.bene.push({ n: n.trim(), b: b.trim() }); }); }) : mut(s => { s.bene.push({ n: 'New contact', b: 'Edit in backend' }); })} style={{ marginTop: 8, marginBottom: 0 }} /></Card>
      </View>}
    </View>
  );
}

function Crypto({ c }) {
  const { th, S, mut, prices, toast, cryptoTab, setCryptoTab } = c;
  const [asset, setAsset] = useState('BTC'); const [w, setW] = useState('NGN'); const [n, setN] = useState(''); const [addr, setAddr] = useState('');
  const num = parseFloat(n) || 0;
  const buy = () => { if (!(num > 0) || num > S.wallets[w]) return toast('Insufficient balance'); const q = num / CUR[w].fx / prices[asset];
    mut(s => { s.wallets[w] -= num; s.crypto[asset] += q; s.tx.unshift({ t: 'Crypto Buy', a: '+' + q.toFixed(6) + ' ' + asset, d: 'Paid ' + fmt(w, num) }); }); toast('Bought ' + asset); setN(''); };
  const sell = () => { if (!(num > 0) || num > S.crypto[asset]) return toast('Insufficient crypto'); const p = num * prices[asset] * CUR[w].fx;
    mut(s => { s.crypto[asset] -= num; s.wallets[w] += p; s.tx.unshift({ t: 'Crypto Sell', a: '+' + fmt(w, p), d: `Sold ${num} ${asset}` }); }); toast('Sold ' + asset); setN(''); };
  const swap = () => { if (!(num > 0) || num > S.crypto[asset]) return toast('Insufficient crypto'); const u = num * prices[asset];
    mut(s => { s.crypto[asset] -= num; s.wallets.USDT += u; s.tx.unshift({ t: 'Crypto Convert', a: '+' + usd(u) + ' USDT', d: `${num} ${asset}` }); }); toast('Converted to USDT wallet'); setN(''); };
  const wd = () => { if (!addr || !(num > 0) || num > S.crypto[asset]) return toast('Check details');
    mut(s => { s.crypto[asset] -= num; s.tx.unshift({ t: 'Crypto Withdrawal', a: '-' + num + ' ' + asset, d: addr.slice(0, 14) + '…' }); }); toast('Withdrawal submitted'); setN(''); };
  const pickers = <Chips th={th} label="Asset" options={Object.keys(PRICE_BASE)} value={asset} onChange={setAsset} />;
  return (
    <View>
      <Chips th={th} options={['Market', 'Buy', 'Sell', 'Convert', 'Deposit', 'Withdraw', 'History']} value={cryptoTab} onChange={setCryptoTab} />
      {cryptoTab === 'Market' && <View><Card th={th}><CryptoRows th={th} S={S} prices={prices} /></Card>
        <H th={th}>Market News</H><Card th={th}><Item th={th} left="USDT stays top stablecoin for cross-border payments" /><T th={th} mute style={{ marginTop: 8 }}>Demo headlines — connect a news API.</T></Card></View>}
      {cryptoTab === 'Buy' && <Card th={th}>{pickers}<Chips th={th} label="Pay with" options={Object.keys(S.wallets)} value={w} onChange={setW} /><Inp th={th} label="Amount in wallet currency" keyboardType="decimal-pad" value={n} onChangeText={setN} /><Btn th={th} primary title="Buy Crypto" onPress={buy} /></Card>}
      {cryptoTab === 'Sell' && <Card th={th}>{pickers}<Chips th={th} label="Receive in" options={Object.keys(S.wallets)} value={w} onChange={setW} /><Inp th={th} label="Crypto amount" keyboardType="decimal-pad" value={n} onChangeText={setN} /><Btn th={th} primary title="Sell Crypto" onPress={sell} /></Card>}
      {cryptoTab === 'Convert' && <View><Converter th={th} prices={prices} /><Card th={th}>{pickers}<Inp th={th} label="Amount to swap into USDT wallet" keyboardType="decimal-pad" value={n} onChangeText={setN} /><Btn th={th} primary title="Swap → USDT" onPress={swap} /></Card></View>}
      {cryptoTab === 'Deposit' && <Card th={th}>{pickers}<T th={th} bold selectable>DEMO-{asset}-{S.ref.code.toLowerCase()}x9f2k7</T><T th={th} mute style={{ marginTop: 8 }}>Demo address — not real. Send only {asset} on the correct network.</T></Card>}
      {cryptoTab === 'Withdraw' && <Card th={th}>{pickers}<Inp th={th} label="Address" value={addr} onChangeText={setAddr} /><Inp th={th} label="Amount" keyboardType="decimal-pad" value={n} onChangeText={setN} /><Btn th={th} primary title="Withdraw" onPress={wd} /></Card>}
      {cryptoTab === 'History' && <Card th={th}><TxRows th={th} S={S} n={30} filter={/Crypto/} /></Card>}
    </View>
  );
}

/* ---------------- PROFILE + SHEETS ---------------- */
const Tog = ({ th, label, value, onChange }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 }}><T th={th}>{label}</T><Switch value={value} onValueChange={onChange} trackColor={{ true: BRAND }} /></View>;

function Profile({ c }) {
  const { th, S, mut, openSheet } = c;
  const items = [['👤 Personal Details', 'pd'], ['👛 Wallets', 'wal'], ['📈 Market', 'mkt'], ['📊 Analytics', 'ana'], ['👥 Referral Program', 'ref'], ['🔐 Security', 'sec'], ['🏦 Bank Accounts', 'bank'], ['🔔 Notification Settings', 'not'], ['🌍 Language Settings', 'lang'], ['💬 Support Center', 'sup']];
  return (
    <View>
      <Hero><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>Your Account</Text><Text style={{ color: '#d1fae5', fontSize: 12 }}>KYC: {S.sec.kyc ? 'Verified ✅' : 'Not verified'}</Text></Hero>
      <Card th={th}><Tog th={th} label="🌗 Dark mode" value={S.dark} onChange={v => mut(n => { n.dark = v; })} />
        {items.map(([t, k]) => <Item key={k} th={th} left={t} right="›" onPress={() => openSheet(k)} />)}</Card>
      <Btn th={th} danger title="Logout / reset demo data" onPress={() => Alert.alert('Logout', 'Clear demo data?', [{ text: 'Cancel' }, { text: 'Yes', onPress: async () => { await AsyncStorage.removeItem('gp'); c.reset(); } }])} />
    </View>
  );
}

function SheetBody({ c, kind }) {
  const { th, S, mut, prices, rates, toast, close } = c;
  const [a, setA] = useState(''); const [w, setW] = useState('NGN'); const [w2, setW2] = useState('USD'); const [msg, setMsg] = useState(''); const [chat, setChat] = useState(['🤖 Hi! How can we help? (24/7)']);
  const num = parseFloat(a) || 0;
  if (kind === 'deposit') return <View><Chips th={th} label="Wallet" options={Object.keys(S.wallets)} value={w} onChange={setW} /><Inp th={th} label="Amount" keyboardType="decimal-pad" value={a} onChangeText={setA} />
    <Btn th={th} primary title="Fund Wallet" onPress={() => { if (!(num > 0)) return; mut(n => { n.wallets[w] += num; n.tx.unshift({ t: 'Deposit', a: '+' + fmt(w, num), d: w + ' wallet' }); }); toast('Wallet funded'); close(); }} />
    <T th={th} mute>Demo mode. Integrate Paystack / Flutterwave for real deposits.</T></View>;
  if (kind === 'withdraw') return <View><Chips th={th} label="From wallet" options={Object.keys(S.wallets)} value={w} onChange={setW} /><Inp th={th} label="Amount" keyboardType="decimal-pad" value={a} onChangeText={setA} />
    <Btn th={th} primary title="Withdraw Instantly" onPress={() => { if (!(num > 0) || num > S.wallets[w]) return toast('Check amount'); mut(n => { n.wallets[w] -= num; n.tx.unshift({ t: 'Withdrawal', a: '-' + fmt(w, num), d: 'To bank' }); }); toast('Payout sent'); close(); }} /></View>;
  if (kind === 'pd') return <View><Inp th={th} label="Full name" /><Inp th={th} label="Email" keyboardType="email-address" autoCapitalize="none" /><Inp th={th} label="Phone" keyboardType="phone-pad" /><Btn th={th} primary title="Save" onPress={() => { toast('Saved'); close(); }} /></View>;
  if (kind === 'wal') return <View><Card th={th}><WalletRows th={th} S={S} /></Card><H th={th}>Currency Exchange</H>
    <Chips th={th} label="From" options={Object.keys(S.wallets)} value={w} onChange={setW} /><Chips th={th} label="To" options={Object.keys(S.wallets)} value={w2} onChange={setW2} />
    <Inp th={th} label="Amount" keyboardType="decimal-pad" value={a} onChangeText={setA} />
    <Btn th={th} primary title="Exchange" onPress={() => { if (!(num > 0) || num > S.wallets[w] || w === w2) return toast('Check details'); const r = num / CUR[w].fx * CUR[w2].fx; mut(n => { n.wallets[w] -= num; n.wallets[w2] += r; n.tx.unshift({ t: 'Exchange', a: `${fmt(w, num)} → ${fmt(w2, r)}`, d: 'Currency exchange' }); }); toast('Exchanged'); close(); }} /></View>;
  if (kind === 'mkt') return <View><Card th={th}><CryptoRows th={th} S={S} prices={prices} /></Card><H th={th}>Highest Paying Gift Cards</H><Card th={th}>{Object.entries(rates).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => <Item key={k} th={th} left={k} right={Math.round(v * 100) + '%'} rightColor={BRAND} />)}</Card>
    <H th={th}>AI Rate Prediction</H><Card th={th}><T th={th} mute>Demo placeholder — connect a forecasting model/API.</T></Card></View>;
  if (kind === 'ana') { const t = S.trades, d = t.filter(x => x.done), vol = t.reduce((s, x) => s + x.amt, 0);
    return <Card th={th}><Item th={th} left="Total trades" right={t.length} /><Item th={th} left="Success rate" right={(t.length ? Math.round(d.length / t.length * 100) : 0) + '%'} /><Item th={th} left="Volume" right={usd(vol)} /><Item th={th} left="Revenue (est. 3% fee)" right={usd(vol * .03)} /><Item th={th} left="Referrals" right={S.ref.count} /></Card>; }
  if (kind === 'ref') return <View><Hero><Text style={{ color: '#d1fae5', fontSize: 12 }}>Your referral code</Text><Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>{S.ref.code}</Text><Text style={{ color: '#d1fae5', fontSize: 12 }}>Earned {usd(S.ref.earn)} · {S.ref.count} referrals</Text></Hero>
    <H th={th}>Leaderboard</H><Card th={th}><Item th={th} left="🥇 Chidi" right="$420" /><Item th={th} left="🥈 Amina" right="$310" /><Item th={th} left="🥉 Kwame" right="$215" /></Card>
    <Btn th={th} title="Simulate referral (+$5 bonus)" onPress={() => mut(n => { n.ref.earn += 5; n.ref.count += 1; })} /></View>;
  if (kind === 'sec') return <View><Card th={th}>{[['kyc', 'KYC Verification'], ['bvn', 'BVN/NIN Verification'], ['face', 'Face Verification'], ['finger', 'Fingerprint Login'], ['twofa', '2FA Authentication']].map(([k, l]) => <Tog key={k} th={th} label={l} value={S.sec[k]} onChange={v => mut(n => { n.sec[k] = v; })} />)}
    <Item th={th} left="PIN Management" right="›" onPress={() => toast('PIN needs backend')} /><Item th={th} left="Device Management" right="This device" /></Card>
    <T th={th} mute>Toggles are UI only. Real checks need a provider (Smile ID, Dojah, Youverify) + expo-local-authentication for biometrics.</T></View>;
  if (kind === 'bank') return <Card th={th}>{S.bene.map((b, i) => <Item key={i} th={th} left={b.n} right={b.b} />)}</Card>;
  if (kind === 'not') return <Card th={th}>{[['trades', 'Trade updates'], ['rates', 'Rate alerts'], ['promos', 'Promotions']].map(([k, l]) => <Tog key={k} th={th} label={l} value={S.notif[k]} onChange={v => mut(n => { n.notif[k] = v; })} />)}</Card>;
  if (kind === 'lang') return <Card th={th}>{['English', 'Français', 'Kiswahili', 'Hausa', 'Yorùbá', 'Português'].map(l => <Item key={l} th={th} left={l} right={S.lang === l ? '✓' : ''} onPress={() => { mut(n => { n.lang = l; }); toast('Language saved (strings not yet translated)'); }} />)}</Card>;
  if (kind === 'sup') return <View><Card th={th}>{chat.map((m, i) => <Item key={i} th={th} left={m} />)}</Card><Inp th={th} placeholder="Type a message" value={msg} onChangeText={setMsg} />
    <Btn th={th} primary title="Send" onPress={() => { if (!msg) return; setChat(x => [...x, '🧑 ' + msg, '🤖 An agent will reply shortly.']); setMsg(''); }} /></View>;
  return null;
}
const TITLES = { deposit: 'Deposit', withdraw: 'Withdraw', pd: 'Personal Details', wal: 'Wallets', mkt: 'Market', ana: 'Analytics', ref: 'Referral Program', sec: 'Security', bank: 'Bank Accounts', not: 'Notifications', lang: 'Language', sup: 'Support Center' };

/* ---------------- APP ---------------- */
export default function App() {
  const [S, setS] = useState(DEF); const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('home'); const [cardsTab, setCardsTab] = useState('Sell'); const [trTab, setTrTab] = useState('Pending'); const [cryptoTab, setCryptoTab] = useState('Market');
  const [prices, setPrices] = useState(PRICE_BASE); const [rates, setRates] = useState(CARD_BASE);
  const [sheet, setSheet] = useState(null); const [toastMsg, setToastMsg] = useState('');
  useEffect(() => { AsyncStorage.getItem('gp').then(v => { if (v) setS(JSON.parse(v)); setReady(true); }); }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem('gp', JSON.stringify(S)); }, [S, ready]);
  useEffect(() => {
    const id = setInterval(() => {
      setPrices(p => { const n = { ...p }; for (const k in n) if (k !== 'USDT') n[k] *= 1 + (Math.random() - .5) * .004; return n; });
      setRates(r => { const n = { ...r }; for (const k in n) n[k] = Math.min(.85, Math.max(.4, n[k] + (Math.random() - .5) * .004)); return n; });
    }, 4000);
    return () => clearInterval(id);
  }, []);
  const th = S.dark ? DARK : LIGHT;
  const mut = fn => setS(p => { const n = clone(p); fn(n); return n; });
  const toast = m => { setToastMsg(m); setTimeout(() => setToastMsg(''), 2200); };
  const c = { th, S, mut, prices, rates, toast, setTab, cardsTab, setCardsTab, trTab, setTrTab, cryptoTab, setCryptoTab, openSheet: setSheet, close: () => setSheet(null), reset: () => { setS({ ...DEF, ref: { ...DEF.ref } }); } };
  const tabs = [['home', '🏠', 'Home'], ['cards', '🎁', 'Gift Cards'], ['transfer', '↔️', 'Transfer'], ['crypto', '₿', 'Crypto'], ['profile', '👤', 'Profile']];
  const Screen = { home: Home, cards: Cards, transfer: Transfer, crypto: Crypto, profile: Profile }[tab];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: th.bg, paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0 }}>
      <StatusBar style={S.dark ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled"><Screen c={c} /></ScrollView>
      <View style={{ flexDirection: 'row', backgroundColor: th.card, borderTopWidth: 1, borderTopColor: th.line, paddingBottom: Platform.OS === 'ios' ? 14 : 4 }}>
        {tabs.map(([k, i, l]) => <TouchableOpacity key={k} onPress={() => setTab(k)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}>
          <Text style={{ fontSize: 20 }}>{i}</Text><Text style={{ fontSize: 11, color: tab === k ? BRAND : th.mute, fontWeight: tab === k ? '700' : '400' }}>{l}</Text></TouchableOpacity>)}
      </View>
      <Modal visible={!!sheet} animationType="slide" transparent onRequestClose={() => setSheet(null)}>
        <View style={{ flex: 1, backgroundColor: '#0009', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: th.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '88%', padding: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ color: th.text, fontSize: 18, fontWeight: '700' }}>{TITLES[sheet]}</Text>
              <TouchableOpacity onPress={() => setSheet(null)}><Text style={{ color: th.text, fontSize: 20 }}>✕</Text></TouchableOpacity></View>
            <ScrollView keyboardShouldPersistTaps="handled">{sheet ? <SheetBody c={c} kind={sheet} /> : null}</ScrollView>
            {toastMsg ? <Text style={{ color: '#fff', backgroundColor: '#111', alignSelf: 'center', padding: 10, borderRadius: 99, marginTop: 8 }}>{toastMsg}</Text> : null}
          </View>
        </View>
      </Modal>
      {toastMsg && !sheet ? <View style={{ position: 'absolute', top: 60, alignSelf: 'center', backgroundColor: '#111', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 99 }}><Text style={{ color: '#fff' }}>{toastMsg}</Text></View> : null}
    </SafeAreaView>
  );
}
