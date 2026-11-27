import { Alert } from "react-native";

export const GUEST_BOOKING_MESSAGE = "Sign in with your verified college email to book a turf.";

export function showGuestBookingPrompt(onSignIn: () => void, onContinueBrowsing: () => void) {
  Alert.alert("Sign in to book", GUEST_BOOKING_MESSAGE, [
    { text: "Continue Browsing", style: "cancel", onPress: onContinueBrowsing },
    { text: "Sign In", onPress: onSignIn },
  ]);
}
