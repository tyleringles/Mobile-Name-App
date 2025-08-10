import React, { useState, useCallback, useMemo } from "react";
import { View, Text, Dimensions, Alert } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  interpolateColor,
} from "react-native-reanimated";
import { Image } from "expo-image";
import { RotateCcw, Heart, X } from "lucide-react-native";

const { width: screenWidth } = Dimensions.get("window");
const SWIPE_THRESHOLD = screenWidth * 0.3;

// Shuffle function to randomize array order
const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

export default function LearnScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showName, setShowName] = useState(false);

  // Animation values
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const rotate = useSharedValue(0);
  const scale = useSharedValue(1);

  // Fetch congregation members
  const {
    data: membersData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["congregation-members"],
    queryFn: async () => {
      const response = await fetch("/api/congregation-members");
      if (!response.ok) {
        throw new Error("Failed to fetch members");
      }
      const data = await response.json();
      return data;
    },
  });

  // Shuffle members every time the data changes
  const members = useMemo(() => {
    if (!membersData?.members) return [];
    const shuffled = shuffleArray(membersData.members);
    console.log("Shuffled members for learning session");
    return shuffled;
  }, [membersData]);

  // Reset current index when members array changes
  React.useEffect(() => {
    setCurrentIndex(0);
    setShowName(false);
  }, [members]);

  const currentMember = members[currentIndex];

  const nextCard = useCallback(() => {
    if (currentIndex < members.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowName(false);
    } else {
      // All cards completed
      Alert.alert(
        "Congratulations!",
        "You've gone through all congregation members! Starting over...",
        [
          {
            text: "OK",
            onPress: () => {
              setCurrentIndex(0);
              setShowName(false);
            },
          },
        ],
      );
    }
  }, [currentIndex, members.length]);

  const resetCard = useCallback(() => {
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);
    rotate.value = withSpring(0);
    scale.value = withSpring(1);
  }, []);

  const handleSwipe = useCallback(
    (direction) => {
      const toX =
        direction === "right" ? screenWidth * 1.5 : -screenWidth * 1.5;

      translateX.value = withTiming(toX, { duration: 300 });
      rotate.value = withTiming(direction === "right" ? 30 : -30, {
        duration: 300,
      });
      scale.value = withTiming(0.8, { duration: 300 });

      setTimeout(() => {
        runOnJS(nextCard)();
        runOnJS(resetCard)();
      }, 300);
    },
    [nextCard, resetCard],
  );

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY * 0.1; // Subtle vertical movement
      rotate.value = interpolate(
        event.translationX,
        [-screenWidth, 0, screenWidth],
        [-30, 0, 30],
      );
      scale.value = interpolate(
        Math.abs(event.translationX),
        [0, SWIPE_THRESHOLD],
        [1, 0.95],
      );
    })
    .onEnd((event) => {
      if (Math.abs(event.translationX) > SWIPE_THRESHOLD) {
        const direction = event.translationX > 0 ? "right" : "left";
        runOnJS(handleSwipe)(direction);
      } else {
        // Snap back to center
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        rotate.value = withSpring(0);
        scale.value = withSpring(1);
      }
    });

  const tapGesture = Gesture.Tap().onStart(() => {
    runOnJS(setShowName)(!showName);
  });

  const combinedGesture = Gesture.Race(panGesture, tapGesture);

  const cardAnimatedStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      translateX.value,
      [-SWIPE_THRESHOLD, 0, SWIPE_THRESHOLD],
      [
        "rgba(239, 68, 68, 0.1)",
        "rgba(255, 255, 255, 1)",
        "rgba(34, 197, 94, 0.1)",
      ],
    );

    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotate.value}deg` },
        { scale: scale.value },
      ],
      backgroundColor,
    };
  });

  const leftIndicatorStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, -50, 0],
      [1, 0.5, 0],
    );
    return { opacity };
  });

  const rightIndicatorStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      translateX.value,
      [0, 50, SWIPE_THRESHOLD],
      [0, 0.5, 1],
    );
    return { opacity };
  });

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingTop: insets.top,
          backgroundColor: "#F9FAFB",
        }}
      >
        <StatusBar style="dark" />
        <Text style={{ fontSize: 18, color: "#6B7280" }}>
          Loading members...
        </Text>
      </View>
    );
  }

  if (error || !members.length) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingTop: insets.top,
          backgroundColor: "#F9FAFB",
          padding: 20,
        }}
      >
        <StatusBar style="dark" />
        <Text style={{ fontSize: 18, color: "#EF4444", textAlign: "center" }}>
          {error ? "Failed to load members" : "No members found"}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: "#6B7280",
            textAlign: "center",
            marginTop: 8,
          }}
        >
          Add some congregation members to get started!
        </Text>
      </View>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#F9FAFB",
        paddingTop: insets.top,
      }}
    >
      <StatusBar style="dark" />

      {/* Header */}
      <View
        style={{
          padding: 20,
          alignItems: "center",
          borderBottomWidth: 1,
          borderBottomColor: "#E5E7EB",
          backgroundColor: "#FFFFFF",
        }}
      >
        <Text
          style={{
            fontSize: 24,
            fontWeight: "bold",
            color: "#1F2937",
          }}
        >
          Learn Names
        </Text>
        <Text
          style={{
            fontSize: 16,
            color: "#6B7280",
            marginTop: 4,
          }}
        >
          {currentIndex + 1} of {members.length}
        </Text>
      </View>

      {/* Card Container */}
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 20,
        }}
      >
        {currentMember && (
          <GestureDetector gesture={combinedGesture}>
            <Animated.View
              style={[
                {
                  width: screenWidth - 40,
                  height: 500,
                  backgroundColor: "#FFFFFF",
                  borderRadius: 20,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.1,
                  shadowRadius: 8,
                  elevation: 8,
                  overflow: "hidden",
                },
                cardAnimatedStyle,
              ]}
            >
              {/* Swipe Indicators */}
              <Animated.View
                style={[
                  {
                    position: "absolute",
                    top: 20,
                    left: 20,
                    zIndex: 10,
                    backgroundColor: "#EF4444",
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 20,
                    flexDirection: "row",
                    alignItems: "center",
                  },
                  leftIndicatorStyle,
                ]}
              >
                <X size={20} color="#FFFFFF" />
                <Text
                  style={{
                    color: "#FFFFFF",
                    fontWeight: "bold",
                    marginLeft: 8,
                  }}
                >
                  DON'T KNOW
                </Text>
              </Animated.View>

              <Animated.View
                style={[
                  {
                    position: "absolute",
                    top: 20,
                    right: 20,
                    zIndex: 10,
                    backgroundColor: "#22C55E",
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 20,
                    flexDirection: "row",
                    alignItems: "center",
                  },
                  rightIndicatorStyle,
                ]}
              >
                <Heart size={20} color="#FFFFFF" />
                <Text
                  style={{
                    color: "#FFFFFF",
                    fontWeight: "bold",
                    marginLeft: 8,
                  }}
                >
                  KNOW
                </Text>
              </Animated.View>

              {/* Member Photo */}
              <View
                style={{
                  flex: 1,
                  backgroundColor: "#F3F4F6",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                {currentMember.photo_url ? (
                  <Image
                    source={{ uri: currentMember.photo_url }}
                    style={{
                      width: "100%",
                      height: "100%",
                    }}
                    contentFit="cover"
                    transition={200}
                  />
                ) : (
                  <View
                    style={{
                      width: 120,
                      height: 120,
                      borderRadius: 60,
                      backgroundColor: "#3B82F6",
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 48,
                        fontWeight: "bold",
                        color: "#FFFFFF",
                      }}
                    >
                      {currentMember.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
              </View>

              {/* Member Info */}
              <View
                style={{
                  padding: 20,
                  backgroundColor: "#FFFFFF",
                }}
              >
                {showName ? (
                  <View>
                    <Text
                      style={{
                        fontSize: 24,
                        fontWeight: "bold",
                        color: "#1F2937",
                        textAlign: "center",
                        marginBottom: 8,
                      }}
                    >
                      {currentMember.name}
                    </Text>
                    {currentMember.age && (
                      <Text
                        style={{
                          fontSize: 16,
                          color: "#6B7280",
                          textAlign: "center",
                        }}
                      >
                        Age {currentMember.age}
                      </Text>
                    )}
                    {currentMember.occupation && (
                      <Text
                        style={{
                          fontSize: 16,
                          color: "#6B7280",
                          textAlign: "center",
                          marginTop: 4,
                        }}
                      >
                        {currentMember.occupation}
                      </Text>
                    )}
                  </View>
                ) : (
                  <Text
                    style={{
                      fontSize: 18,
                      color: "#6B7280",
                      textAlign: "center",
                      fontStyle: "italic",
                    }}
                  >
                    Tap to reveal name
                  </Text>
                )}
              </View>
            </Animated.View>
          </GestureDetector>
        )}
      </View>

      {/* Instructions */}
      <View
        style={{
          padding: 20,
          backgroundColor: "#FFFFFF",
          borderTopWidth: 1,
          borderTopColor: "#E5E7EB",
        }}
      >
        <Text
          style={{
            fontSize: 14,
            color: "#6B7280",
            textAlign: "center",
            lineHeight: 20,
          }}
        >
          Swipe right if you know them {"\n"}
          Swipe left if you don't know them {"\n"}
          Tap the card to reveal/hide the name
        </Text>
      </View>
    </View>
  );
}
