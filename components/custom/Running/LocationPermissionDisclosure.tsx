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
import useStyles, { RunningCustomStyles } from "./useStyles";
import { Button } from "../Button";
import { SeverityEnum } from "@/shared/enum/SeverityEnum";
import { AppMessagesEnum } from "@/shared/enum/AppMessagesEnum";

interface Props {
  visible: boolean;
  t: (code: AppMessagesEnum) => string;
  onAccept: () => void;
  onDecline: () => void;
  customStyle: RunningCustomStyles;
}

export function LocationPermissionDisclosure({
  visible,
  t,
  onAccept,
  onDecline,
  customStyle,
}: Props) {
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
            {t(AppMessagesEnum.BACKGROUND_LOCATION_ACCESS)}
          </Text>
          {/* Required disclosure text (Google Play policy) */}
          <Text style={[styles.body, customStyle.body]}>
            <Text style={styles.bold}>GymApp</Text>
            {t(AppMessagesEnum.BACKGROUND_LOCATION_BODY)}
          </Text>
          <Text style={[styles.body, customStyle.body]}>
            {t(AppMessagesEnum.BACKGROUND_LOCATION_USAGE_INTRO)}
            {"\n\n"} {"• "}
            {t(AppMessagesEnum.BACKGROUND_LOCATION_USAGE_LIST_1)}
            {"\n"}
            {"• "}
            {t(AppMessagesEnum.BACKGROUND_LOCATION_USAGE_LIST_2)}
            {"\n"} {"• "}
            {t(AppMessagesEnum.BACKGROUND_LOCATION_USAGE_LIST_3)}
            {"\n"} {"• "}
            {t(AppMessagesEnum.BACKGROUND_LOCATION_USAGE_LIST_4)}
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
                {t(AppMessagesEnum.BACKGROUND_SELECT_NEXT_SCREEN)}
                <Text style={styles.bold}>
                  {t(AppMessagesEnum.BACKGROUND_ALLOW_ALL_THE_TIME)}
                </Text>
                {t(AppMessagesEnum.BACKGROUND_TO_ENABLE)}
              </Text>
            </View>
          )}
          <Text style={[styles.note, customStyle.note]}>
            {t(AppMessagesEnum.BACKGROUND_LOCATION_NOTE)}
          </Text>
          {/* Buttons */}
          <Button
            onPress={onAccept}
            icon="check"
            severity={SeverityEnum.PRIMARY}
            style={{ bottom: 10 }}
            title={t(AppMessagesEnum.BACKGROUND_LOCATION_ALLOW_BUTTON)}
          />
          <Button
            onPress={onDecline}
            icon="close"
            severity={SeverityEnum.DANGER}
            title={t(AppMessagesEnum.BACKGROUND_LOCATION_NOT_NOW_BUTTON)}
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
