import {
  client,
  DATABASE_ID,
  databases,
  HABIT_COMPLETED_COLLECTION_ID,
  HABITS_COLLECTION_ID,
  RealtimeResponse,
} from '@/lib/appwrite';
import { useAuth } from '@/lib/auth.contexnt';
import { Habit, HabitCompletion } from '@/types/databases.type';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ID, Query } from 'react-native-appwrite';
import { Swipeable } from 'react-native-gesture-handler';
import { Button, Surface, Text } from 'react-native-paper';

export default function Index() {
  const { signOut, user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completedHabit, setCompletedHabit] = useState<string[]>([]);

  const swipeableRefs = useRef({});

  useEffect(() => {
    if (user) {
      const habitsChannel = `databases.${DATABASE_ID}.collections.${HABITS_COLLECTION_ID}.documents`;
      const habitsSubcription = client.subscribe(
        habitsChannel,
        (res: RealtimeResponse) => {
          if (
            res.events.includes('databses.*.collections.*.documents.*.create')
          ) {
            fetchHabits();
          } else if (
            res.events.includes('databses.*.collections.*.documents.*.update')
          ) {
            fetchHabits();
          } else if (
            res.events.includes('databses.*.collections.*.documents.*.delete')
          ) {
            fetchHabits();
          }
        }
      );

      const completionsChannel = `databases.${DATABASE_ID}.collections.${HABIT_COMPLETED_COLLECTION_ID}.documents`;
      const completionsSubcription = client.subscribe(
        completionsChannel,
        (res: RealtimeResponse) => {
          if (
            res.events.includes('databses.*.collections.*.documents.*.create')
          ) {
            fetchTodayCompletion();
          }
        }
      );

      fetchHabits();
      fetchTodayCompletion();

      return () => {
        habitsSubcription();
        completionsSubcription();
      };
    }
  }, [user]);

  const fetchHabits = async () => {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        HABITS_COLLECTION_ID,
        [Query.equal('user_id', user?.$id ?? '')]
      );
      setHabits(response.documents as Habit[]);
    } catch (error) {
      console.log(error, 'error fetch habits');
    }
  };

  const fetchTodayCompletion = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const response = await databases.listDocuments(
        DATABASE_ID,
        HABIT_COMPLETED_COLLECTION_ID,
        [
          Query.equal('user_id', user?.$id ?? ''),
          Query.greaterThanEqual('completed_at', today.toISOString()),
        ]
      );
      const completions = response.documents as HabitCompletion[];
      setCompletedHabit(completions.map((c) => c.$id));
    } catch (error) {
      console.log(error, 'error fetch habits completion');
    }
  };

  const handleDeleteHabit = async (id: string) => {
    try {
      const result = await databases.deleteDocument(
        DATABASE_ID,
        HABITS_COLLECTION_ID,
        id
      );
      console.log(result, 'result delete habit');
    } catch (error) {
      console.log(error, 'erorr delete habit');
    }
  };

  const handleCompleteHabit = async (id: string) => {
    if (!user || completedHabit.includes(id)) return;
    const currentDate = new Date().toISOString();
    try {
      const res = await databases.createDocument(
        DATABASE_ID,
        HABIT_COMPLETED_COLLECTION_ID,
        ID.unique(),
        {
          habit_id: id,
          user_id: user?.$id,
          completed_at: currentDate,
        }
      );

      const habit = habits.find((h) => h?.$id === id);
      if (!habit) return;

      const resUpdate = await databases.updateDocument(
        DATABASE_ID,
        HABITS_COLLECTION_ID,
        id,
        {
          streak_count: habit.streak_count + 1,
          last_completed: currentDate,
        }
      );
    } catch (error) {
      console.log(error, 'error handle complete habit');
    }
  };

  const isHabitCompleted = (habitId: string) =>
    completedHabit.includes(habitId);

  const renderLeftAction = () => (
    <View style={styles.swipeActionLeft}>
      <MaterialCommunityIcons
        name="trash-can-outline"
        size={32}
        color={'#fff'}
      />
    </View>
  );
  const renderRightAction = (habitId: string) => {
    return (
      <View style={styles.swipeActionRight}>
        {isHabitCompleted(habitId) ? (
          <Text style={{ color: '#fff' }}>Completed!</Text>
        ) : (
          <MaterialCommunityIcons
            name="check-circle-outline"
            size={32}
            color={'#fff'}
          />
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>
          Today's Habits
        </Text>
        <Button mode="text" onPress={signOut} icon={'logout'}>
          Sign Out
        </Button>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {habits.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              No Habits yet. Add your first Habit!
            </Text>
          </View>
        ) : (
          habits.map((habit, index) => (
            <Swipeable
              ref={(ref) => {
                swipeableRefs.current[habit.$id] = ref;
              }}
              key={index}
              overshootLeft={false}
              overshootRight={false}
              renderLeftActions={renderLeftAction}
              renderRightActions={() => {
                return renderRightAction(habit.$id);
              }}
              onSwipeableOpen={(direction) => {
                if (direction === 'left') {
                  handleDeleteHabit(habit.$id);
                } else if (direction === 'right') {
                  handleCompleteHabit(habit.$id);
                }

                swipeableRefs.current[habit.$id]?.close();
              }}
            >
              <Surface
                style={[
                  styles.card,
                  isHabitCompleted(habit.$id) && styles.cardCompleted,
                ]}
                elevation={0}
              >
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>{habit.title}</Text>
                  <Text style={styles.cardDescription}>
                    {habit.description}
                  </Text>
                  <View style={styles.cardFooter}>
                    <View style={styles.streakBadge}>
                      <MaterialCommunityIcons
                        name="fire"
                        size={18}
                        color={'#ff9800'}
                      />
                      <Text style={styles.streakText}>
                        {habit.streak_count} day streak
                      </Text>
                    </View>

                    <View style={styles.frequencyBadge}>
                      <Text style={styles.frequencyText}>
                        {habit.frequency.charAt(0).toUpperCase() +
                          habit.frequency.slice(1)}
                      </Text>
                    </View>
                  </View>
                </View>
              </Surface>
            </Swipeable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontWeight: 'bold',
  },
  card: {
    marginBottom: 18,
    borderRadius: 18,
    backgroundColor: '#f7f2fa',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  cardContent: {
    padding: 20,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#22223b',
  },
  cardDescription: {
    fontSize: 15,
    marginBottom: 16,
    color: '#6c6c80',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff3e0',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  streakText: {
    marginLeft: 6,
    color: '#ff9800',
    fontWeight: 'bold',
    fontSize: 14,
  },
  frequencyBadge: {
    backgroundColor: '#ede7f6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  frequencyText: {
    color: '#7c4dff',
    fontWeight: 'bold',
    fontSize: 14,
  },

  btnLogin: {
    width: 200,
    height: 50,
    backgroundColor: 'coral',
    borderRadius: 8,
    textAlignVertical: 'center',
    textAlign: 'center',
  },

  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateText: {
    color: '#666',
  },
  swipeActionLeft: {
    backgroundColor: '#e53935',
    justifyContent: 'center',
    alignItems: 'flex-start',
    flex: 1,
    borderRadius: 18,
    marginBottom: 18,
    marginTop: 2,
    paddingLeft: 16,
  },
  swipeActionRight: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    flex: 1,
    backgroundColor: '#4caf50',
    borderRadius: 18,
    marginBottom: 18,
    marginTop: 2,
    paddingRight: 16,
  },

  cardCompleted: {
    // backgroundColor: '#f7f2fa',
    opacity: 0.6,
  },
});
