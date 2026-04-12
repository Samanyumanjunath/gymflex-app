import { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, Animated } from 'react-native';
import { router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { usePartnerStore } from '@/store/partner';
import { brandColors } from '@/config/theme';

type ScanState = 'idle' | 'scanning' | 'success' | 'error';

export default function QRScannerScreen() {
  const { scanQR, clearScanResult, lastScanned } = usePartnerStore();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [scanLinePos] = useState(new Animated.Value(0));
  const [pulseAnim] = useState(new Animated.Value(1));
  const cooldownRef = useRef(false);

  // Scan line animation while active
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLinePos, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(scanLinePos, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  // Pulse the frame when idle
  useEffect(() => {
    if (scanState !== 'idle') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.04, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [scanState]);

  // Handle result from store
  useEffect(() => {
    if (lastScanned === null) return;
    setScanState(lastScanned.success ? 'success' : 'error');
    const timer = setTimeout(() => {
      setScanState('idle');
      clearScanResult();
      cooldownRef.current = false;
    }, 3000);
    return () => clearTimeout(timer);
  }, [lastScanned]);

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (cooldownRef.current) return;
    cooldownRef.current = true;
    setScanState('scanning');
    clearScanResult();
    // Give a brief visual "reading" moment
    setTimeout(() => scanQR(data), 400);
  };

  // --- Permission states ---
  if (!permission) {
    return (
      <View style={[styles.container, styles.centered]}>
        <StatusBar barStyle="light-content" />
        <Text style={styles.permText}>Checking camera permission…</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.centered]}>
        <StatusBar barStyle="light-content" />
        <TouchableOpacity style={styles.backBtnAlt} onPress={() => router.back()}>
          <Text style={styles.closeBtnText}>✕ Close</Text>
        </TouchableOpacity>
        <Text style={styles.permIcon}>📷</Text>
        <Text style={styles.permTitle}>Camera Access Needed</Text>
        <Text style={styles.permText}>
          GymFlex needs camera access to scan member QR passes.
        </Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Allow Camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isActive = scanState === 'idle' || scanState === 'scanning';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>✕ Close</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Scan Member QR</Text>
        <View style={{ width: 70 }} />
      </View>

      {/* Camera + overlay */}
      <View style={styles.viewfinderContainer}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          facing="back"
          onBarcodeScanned={isActive ? handleBarcodeScanned : undefined}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        />

        {/* Dark overlay with cutout illusion via corner brackets */}
        <Animated.View style={[styles.frame, { transform: [{ scale: pulseAnim }] }]}>
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />

          {/* Animated scan line */}
          {isActive && (
            <Animated.View
              style={[
                styles.scanLine,
                {
                  transform: [{
                    translateY: scanLinePos.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 220],
                    }),
                  }],
                },
              ]}
            />
          )}

          {/* Result overlays */}
          {scanState === 'success' && (
            <View style={[styles.resultOverlay, { backgroundColor: '#00C85340' }]}>
              <Text style={styles.resultIcon}>✅</Text>
              <Text style={[styles.resultText, { color: brandColors.primary }]}>
                {lastScanned?.message ?? 'Access granted!'}
              </Text>
              {lastScanned?.userName && (
                <Text style={styles.resultUser}>{lastScanned.userName}</Text>
              )}
            </View>
          )}

          {scanState === 'error' && (
            <View style={[styles.resultOverlay, { backgroundColor: '#FF525240' }]}>
              <Text style={styles.resultIcon}>❌</Text>
              <Text style={[styles.resultText, { color: '#FF5252' }]}>
                {lastScanned?.message ?? 'Invalid QR'}
              </Text>
            </View>
          )}

          {scanState === 'scanning' && (
            <View style={styles.resultOverlay}>
              <Text style={styles.scanningText}>Reading…</Text>
            </View>
          )}
        </Animated.View>

        {/* Dim surround */}
        <View style={styles.dimTop} />
        <View style={styles.dimBottom} />
        <View style={styles.dimLeft} />
        <View style={styles.dimRight} />
      </View>

      {/* Instruction card */}
      <View style={styles.instructionCard}>
        <Text style={styles.instructionTitle}>
          {scanState === 'idle' ? 'Point camera at QR' :
           scanState === 'scanning' ? 'Reading QR code…' :
           scanState === 'success' ? 'Access granted!' : 'Access denied'}
        </Text>
        <Text style={styles.instructionSub}>
          {scanState === 'idle'
            ? 'Ask the member to open their QR pass in GymFlex.'
            : scanState === 'scanning'
            ? 'Please wait…'
            : 'Scanner will reset automatically.'}
        </Text>
      </View>
    </View>
  );
}

const FRAME_SIZE = 260;
const CORNER = 26;
const CORNER_WIDTH = 4;
const DIM = '#00000085';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  centered: { justifyContent: 'center', alignItems: 'center', gap: 16, padding: 32 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16,
    zIndex: 10,
  },
  closeBtn: { paddingHorizontal: 4 },
  backBtnAlt: { position: 'absolute', top: 56, left: 20 },
  closeBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  title: { color: '#fff', fontSize: 17, fontWeight: '800' },

  // Camera
  viewfinderContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  frame: {
    width: FRAME_SIZE, height: FRAME_SIZE,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
    zIndex: 2,
  },
  // Corner brackets
  corner: { position: 'absolute', width: CORNER, height: CORNER },
  cornerTL: {
    top: 0, left: 0,
    borderTopWidth: CORNER_WIDTH, borderLeftWidth: CORNER_WIDTH,
    borderColor: brandColors.secondary,
  },
  cornerTR: {
    top: 0, right: 0,
    borderTopWidth: CORNER_WIDTH, borderRightWidth: CORNER_WIDTH,
    borderColor: brandColors.secondary,
  },
  cornerBL: {
    bottom: 0, left: 0,
    borderBottomWidth: CORNER_WIDTH, borderLeftWidth: CORNER_WIDTH,
    borderColor: brandColors.secondary,
  },
  cornerBR: {
    bottom: 0, right: 0,
    borderBottomWidth: CORNER_WIDTH, borderRightWidth: CORNER_WIDTH,
    borderColor: brandColors.secondary,
  },
  scanLine: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: 2, backgroundColor: brandColors.secondary + 'DD',
    shadowColor: brandColors.secondary, shadowOpacity: 0.9,
    shadowRadius: 6, shadowOffset: { width: 0, height: 0 },
  },
  resultOverlay: {
    position: 'absolute', inset: 0,
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  resultIcon: { fontSize: 48 },
  resultText: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  resultUser: { color: '#fff', fontSize: 14, opacity: 0.85 },
  scanningText: { color: brandColors.secondary, fontSize: 15, fontWeight: '700' },
  // Dim surround panels
  dimTop: {
    position: 'absolute', top: 0, left: 0, right: 0,
    bottom: '50%', marginBottom: FRAME_SIZE / 2, backgroundColor: DIM,
  },
  dimBottom: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    top: '50%', marginTop: FRAME_SIZE / 2, backgroundColor: DIM,
  },
  dimLeft: {
    position: 'absolute', left: 0, top: '50%', bottom: '50%',
    marginTop: -(FRAME_SIZE / 2), marginBottom: -(FRAME_SIZE / 2),
    right: '50%', marginRight: FRAME_SIZE / 2, backgroundColor: DIM,
  },
  dimRight: {
    position: 'absolute', right: 0, top: '50%', bottom: '50%',
    marginTop: -(FRAME_SIZE / 2), marginBottom: -(FRAME_SIZE / 2),
    left: '50%', marginLeft: FRAME_SIZE / 2, backgroundColor: DIM,
  },
  // Bottom
  instructionCard: {
    backgroundColor: brandColors.surface,
    paddingHorizontal: 24, paddingVertical: 20,
    paddingBottom: 40, alignItems: 'center', gap: 6,
  },
  instructionTitle: { color: brandColors.onBackground, fontSize: 17, fontWeight: '800' },
  instructionSub: {
    color: brandColors.onSurface, opacity: 0.5, fontSize: 13, textAlign: 'center',
  },
  // Permission screen
  permIcon: { fontSize: 56 },
  permTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  permText: { color: '#ffffff80', fontSize: 14, textAlign: 'center', lineHeight: 22 },
  permBtn: {
    backgroundColor: brandColors.secondary,
    borderRadius: 14, paddingVertical: 14, paddingHorizontal: 32,
  },
  permBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
