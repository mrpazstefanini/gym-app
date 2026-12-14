import { View, StyleSheet, FlatList } from "react-native";
import { useRouter } from "expo-router";

import Card from "@/components/custom/Card";
import { useMemo } from "react";
import Container from "@/components/custom/Container";
import { AppMessagesEnum } from "@/shared/enum/AppMessagesEnum";
import { useTranslation } from "@/hooks/useTranslation";
import { useSelector } from "react-redux";
import { RootReduxState } from "@/redux";
import useAddSkeletonListHOC from "@/hooks/useAddSkeletonListHOC";
import { IconType } from "@/shared/types/IconType";
import { ITraining } from "@/shared/models/ITraining";
import { ITrainingByUser } from "@/shared/models/ITrainingByUser";

export default function ExercisesTab() {
  const { t } = useTranslation();
  const router = useRouter();

  const {
    list: trainingList,
    loading: loadingTrainingList,
    error,
  } = useSelector((state: RootReduxState) => state.training);

  const { trainingByUserList, loading: loadingTrainingByUser } = useSelector(
    (state: RootReduxState) => state.trainingByUser,
  );

  const isLoading = useMemo(
    () => Boolean(loadingTrainingList || loadingTrainingByUser),
    [loadingTrainingList, loadingTrainingByUser],
  );

  const enrichedTrainingList = useMemo(() => {
    if (!trainingList) return [];

    return trainingList.map((training: ITraining) => {
      const trainingByUser = trainingByUserList?.find(
        (tbu: ITrainingByUser) => tbu.trainingId === training.id,
      );

      return {
        ...training,
        completed: trainingByUser?.completed ?? false,
        trainingByUser: trainingByUser ?? null,
      };
    });
  }, [trainingList, trainingByUserList]);

  // ✅ Tracks which trainings are completed as a serialized string
  // FlatList uses extraData to know it must re-render items when this changes
  const completionExtraData = useMemo(
    () => enrichedTrainingList.map((t) => `${t.id}:${t.completed}`).join(","),
    [enrichedTrainingList],
  );

  const ListWithSkeleton = useAddSkeletonListHOC({
    isLoading,
    emptyListMessage: t(AppMessagesEnum.TRAINING_ID_NOT_FOUND),
    list: enrichedTrainingList,
    component: <></>,
  });

  return (
    <Container style={styles.container}>
      {!isLoading && enrichedTrainingList.length > 0 ? (
        <FlatList
          showsVerticalScrollIndicator
          data={enrichedTrainingList}
          keyExtractor={(item) => item.id}
          extraData={completionExtraData}
          renderItem={({ item: training }) => {
            const sourceImage = training?.imagePath
              ? { uri: training.imagePath }
              : require("@/assets/images/default-exercise.jpg");
            const centerIcon: { centerIcon: IconType } | {} = training.completed
              ? { centerIcon: "check-circle" as const }
              : {};
            return (
              <View style={styles.cardWrapper} key={training.id}>
                <Card
                  onPress={() => {
                    router.push({
                      pathname:
                        "/(authenticated)/(stacks)/(StacksByExercisesTab)/trainingByUserListStack/",
                      params: {
                        trainingName: training.name,
                        trainingId: training.id,
                        trainingList: JSON.stringify(trainingList),
                        trainingByUser: JSON.stringify(training.trainingByUser),
                      },
                    });
                  }}
                  {...centerIcon}
                  leftLabel={training.name}
                  source={sourceImage}
                  isLoading={isLoading}
                />
              </View>
            );
          }}
        />
      ) : (
        <ListWithSkeleton />
      )}
    </Container>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "space-between",
  },
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  view: { flex: 1, width: "100%" },
  cardWrapper: {
    marginBottom: 10,
  },
});
