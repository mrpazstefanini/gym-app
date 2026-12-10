import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import useStyles from "./useStyles";
import { Button } from "../Button";
import { SeverityEnum } from "@/shared/enum/SeverityEnum";

interface Props {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function LocationPermissionDisclosure({
  visible,
  onAccept,
  onDecline,
}: Props) {
  const { customStyle } = useStyles();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
    >
      <View style={[styles.overlay, customStyle.popupBackground]}>
        <View style={[styles.container, customStyle.popupBackground]}>
          {/* Icon */}
          <View style={styles.iconContainer}>
            <Ionicons
              name="location"
              size={48}
              color={customStyle.icons.color}
            />
          </View>
          {/* Title */}
          <Text style={[styles.title, customStyle.title]}>
            Background Location Access
          </Text>
          {/* Required disclosure text (Google Play policy) */}
          <Text style={[styles.body, customStyle.body]}>
            <Text style={styles.bold}>GymApp</Text> collects location data to
            track your running route even when the app is closed or not in use.
          </Text>
          <Text style={[styles.body, customStyle.body]}>
            This is used to:{"\n\n"} {"• "}Map your complete running route{"\n"}
            {"• "}Calculate accurate distance and pace{"\n"} {"• "}Track speed
            throughout your session{"\n"} {"• "}Continue recording if you lock
            your screen
          </Text>
          {/* Android-specific instruction */}
          {Platform.OS === "android" && (
            <View style={[styles.androidNote, customStyle.androidNote]}>
              <Ionicons
                name="information-circle"
                size={16}
                color={customStyle.icons.color}
              />
              <Text
                style={[styles.androidNoteText, customStyle.androidNoteText]}
              >
                On the next screen, select
                <Text style={styles.bold}>"Allow all the time"</Text> to enable
                background tracking.
              </Text>
            </View>
          )}
          <Text style={[styles.note, customStyle.note]}>
            A notification will be shown while tracking is active. You can stop
            tracking at any time from within the app.
          </Text>
          {/* Buttons */}
          <Button
            onPress={onAccept}
            icon="check"
            severity={SeverityEnum.PRIMARY}
            style={{ bottom: 10 }}
            title="Allow Background Location"
          />
          <Button
            onPress={onDecline}
            icon="close"
            severity={SeverityEnum.DANGER}
            title="Not Now (limited tracking)"
          />

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  container: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  iconContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 16,
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  bold: {
    fontWeight: "700",
  },
  androidNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    gap: 8,
  },
  androidNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  note: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 24,
    fontStyle: "italic",
  },
  acceptButton: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  acceptText: {
    fontSize: 16,
    fontWeight: "700",
  },
  declineButton: {
    paddingVertical: 12,
    alignItems: "center",
  },
  declineText: {
    fontSize: 14,
  },
});
