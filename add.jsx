import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Camera, Image as ImageIcon, User, Save, X } from "lucide-react-native";
import useUpload from "@/utils/useUpload";
import KeyboardAvoidingAnimatedView from "@/components/KeyboardAvoidingAnimatedView";

export default function AddMemberScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [upload, { loading: uploadLoading }] = useUpload();

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    occupation: "",
    family_info: "",
    interests: "",
    contact_info: "",
    notes: "",
    photo_url: null,
  });
  const [selectedImage, setSelectedImage] = useState(null);
  const [errors, setErrors] = useState({});

  // Create member mutation
  const createMemberMutation = useMutation({
    mutationFn: async (memberData) => {
      const response = await fetch("/api/congregation-members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(memberData),
      });
      if (!response.ok) {
        throw new Error("Failed to create member");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["congregation-members"] });
      Alert.alert("Success!", "Member added successfully", [
        {
          text: "OK",
          onPress: () => {
            // Reset form
            setFormData({
              name: "",
              age: "",
              occupation: "",
              family_info: "",
              interests: "",
              contact_info: "",
              notes: "",
              photo_url: null,
            });
            setSelectedImage(null);
            setErrors({});
          },
        },
      ]);
    },
    onError: (error) => {
      Alert.alert("Error", "Failed to add member. Please try again.");
    },
  });

  const requestCameraPermissions = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Camera Permission Required",
        "Please allow camera access to take photos.",
        [{ text: "OK" }],
      );
      return false;
    }
    return true;
  };

  const requestMediaLibraryPermissions = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Photo Library Permission Required",
        "Please allow photo library access to choose photos.",
        [{ text: "OK" }],
      );
      return false;
    }
    return true;
  };

  const takePhoto = useCallback(async () => {
    const hasPermission = await requestCameraPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        setSelectedImage(result.assets[0]);
      }
    } catch (error) {
      console.error("Camera error:", error);
      Alert.alert("Error", "Failed to take photo. Please try again.");
    }
  }, []);

  const pickImage = useCallback(async () => {
    const hasPermission = await requestMediaLibraryPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        setSelectedImage(result.assets[0]);
      }
    } catch (error) {
      console.error("Photo library error:", error);
      Alert.alert(
        "Error",
        "Failed to select photo from library. Please try again.",
      );
    }
  }, []);

  const showImageOptions = () => {
    Alert.alert("Add Photo", "Choose how you want to add a photo", [
      {
        text: "Take Photo",
        onPress: takePhoto,
      },
      {
        text: "Choose from Gallery",
        onPress: pickImage,
      },
      {
        text: "Cancel",
        style: "cancel",
      },
    ]);
  };

  const removeImage = useCallback(() => {
    setSelectedImage(null);
    setFormData((prev) => ({ ...prev, photo_url: null }));
  }, []);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (
      formData.age &&
      (isNaN(formData.age) ||
        parseInt(formData.age) < 0 ||
        parseInt(formData.age) > 150)
    ) {
      newErrors.age = "Please enter a valid age";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = useCallback(async () => {
    if (!validateForm()) {
      return;
    }

    let photoUrl = formData.photo_url;

    // Upload image if selected
    if (selectedImage) {
      const { url, error } = await upload({ reactNativeAsset: selectedImage });
      if (error) {
        Alert.alert("Error", "Failed to upload image. Please try again.");
        return;
      }
      photoUrl = url;
    }

    // Prepare data for submission
    const memberData = {
      ...formData,
      age: formData.age ? parseInt(formData.age) : null,
      photo_url: photoUrl,
    };

    createMemberMutation.mutate(memberData);
  }, [formData, selectedImage, upload, createMemberMutation]);

  const updateFormData = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const isLoading = createMemberMutation.isPending || uploadLoading;

  return (
    <KeyboardAvoidingAnimatedView style={{ flex: 1 }} behavior="padding">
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
            Add New Member
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: "#6B7280",
              marginTop: 4,
            }}
          >
            Fill in the details below
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Photo Section */}
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 16,
              padding: 20,
              marginBottom: 16,
              alignItems: "center",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: "600",
                color: "#1F2937",
                marginBottom: 16,
              }}
            >
              Photo
            </Text>

            {selectedImage ? (
              <View style={{ alignItems: "center" }}>
                <View
                  style={{
                    width: 120,
                    height: 120,
                    borderRadius: 60,
                    overflow: "hidden",
                    marginBottom: 12,
                  }}
                >
                  <Image
                    source={{ uri: selectedImage.uri }}
                    style={{ width: "100%", height: "100%" }}
                    contentFit="cover"
                    transition={200}
                  />
                </View>
                <View style={{ flexDirection: "row", gap: 12 }}>
                  <TouchableOpacity
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      backgroundColor: "#3B82F6",
                      borderRadius: 8,
                    }}
                    onPress={showImageOptions}
                  >
                    <Camera size={16} color="#FFFFFF" />
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontWeight: "600",
                        marginLeft: 8,
                      }}
                    >
                      Change
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      backgroundColor: "#EF4444",
                      borderRadius: 8,
                    }}
                    onPress={removeImage}
                  >
                    <X size={16} color="#FFFFFF" />
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontWeight: "600",
                        marginLeft: 8,
                      }}
                    >
                      Remove
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={{ alignItems: "center" }}>
                <View
                  style={{
                    width: 120,
                    height: 120,
                    borderRadius: 60,
                    backgroundColor: "#F3F4F6",
                    borderWidth: 2,
                    borderColor: "#D1D5DB",
                    borderStyle: "dashed",
                    justifyContent: "center",
                    alignItems: "center",
                    marginBottom: 16,
                  }}
                >
                  <ImageIcon size={32} color="#9CA3AF" />
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#6B7280",
                      marginTop: 8,
                      textAlign: "center",
                    }}
                  >
                    No Photo
                  </Text>
                </View>

                <View style={{ flexDirection: "row", gap: 12 }}>
                  <TouchableOpacity
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                      backgroundColor: "#3B82F6",
                      borderRadius: 8,
                      flex: 1,
                      justifyContent: "center",
                    }}
                    onPress={takePhoto}
                  >
                    <Camera size={20} color="#FFFFFF" />
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontWeight: "600",
                        marginLeft: 8,
                      }}
                    >
                      Take Photo
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                      backgroundColor: "#10B981",
                      borderRadius: 8,
                      flex: 1,
                      justifyContent: "center",
                    }}
                    onPress={pickImage}
                  >
                    <ImageIcon size={20} color="#FFFFFF" />
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontWeight: "600",
                        marginLeft: 8,
                      }}
                    >
                      From Gallery
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* Form Fields */}
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 16,
              padding: 20,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}
          >
            {/* Name */}
            <View style={{ marginBottom: 16 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#374151",
                  marginBottom: 8,
                }}
              >
                Name *
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: errors.name ? "#EF4444" : "#D1D5DB",
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  fontSize: 16,
                  backgroundColor: "#FFFFFF",
                }}
                value={formData.name}
                onChangeText={(value) => updateFormData("name", value)}
                placeholder="Enter full name"
                placeholderTextColor="#9CA3AF"
              />
              {errors.name && (
                <Text style={{ color: "#EF4444", fontSize: 14, marginTop: 4 }}>
                  {errors.name}
                </Text>
              )}
            </View>

            {/* Age */}
            <View style={{ marginBottom: 16 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#374151",
                  marginBottom: 8,
                }}
              >
                Age
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: errors.age ? "#EF4444" : "#D1D5DB",
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  fontSize: 16,
                  backgroundColor: "#FFFFFF",
                }}
                value={formData.age}
                onChangeText={(value) => updateFormData("age", value)}
                placeholder="Enter age"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
              />
              {errors.age && (
                <Text style={{ color: "#EF4444", fontSize: 14, marginTop: 4 }}>
                  {errors.age}
                </Text>
              )}
            </View>

            {/* Occupation */}
            <View style={{ marginBottom: 16 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#374151",
                  marginBottom: 8,
                }}
              >
                Occupation
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: "#D1D5DB",
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  fontSize: 16,
                  backgroundColor: "#FFFFFF",
                }}
                value={formData.occupation}
                onChangeText={(value) => updateFormData("occupation", value)}
                placeholder="Enter occupation"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            {/* Family Info */}
            <View style={{ marginBottom: 16 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#374151",
                  marginBottom: 8,
                }}
              >
                Family Information
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: "#D1D5DB",
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  fontSize: 16,
                  backgroundColor: "#FFFFFF",
                  height: 80,
                  textAlignVertical: "top",
                }}
                value={formData.family_info}
                onChangeText={(value) => updateFormData("family_info", value)}
                placeholder="Spouse, children, etc."
                placeholderTextColor="#9CA3AF"
                multiline
              />
            </View>

            {/* Interests */}
            <View style={{ marginBottom: 16 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#374151",
                  marginBottom: 8,
                }}
              >
                Interests & Hobbies
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: "#D1D5DB",
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  fontSize: 16,
                  backgroundColor: "#FFFFFF",
                  height: 80,
                  textAlignVertical: "top",
                }}
                value={formData.interests}
                onChangeText={(value) => updateFormData("interests", value)}
                placeholder="Hobbies, interests, activities"
                placeholderTextColor="#9CA3AF"
                multiline
              />
            </View>

            {/* Contact Info */}
            <View style={{ marginBottom: 16 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#374151",
                  marginBottom: 8,
                }}
              >
                Contact Information
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: "#D1D5DB",
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  fontSize: 16,
                  backgroundColor: "#FFFFFF",
                }}
                value={formData.contact_info}
                onChangeText={(value) => updateFormData("contact_info", value)}
                placeholder="Email, phone number"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
              />
            </View>

            {/* Notes */}
            <View style={{ marginBottom: 20 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#374151",
                  marginBottom: 8,
                }}
              >
                Notes
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: "#D1D5DB",
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  fontSize: 16,
                  backgroundColor: "#FFFFFF",
                  height: 100,
                  textAlignVertical: "top",
                }}
                value={formData.notes}
                onChangeText={(value) => updateFormData("notes", value)}
                placeholder="Additional notes or information"
                placeholderTextColor="#9CA3AF"
                multiline
              />
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={{
                backgroundColor: isLoading ? "#9CA3AF" : "#3B82F6",
                paddingVertical: 16,
                borderRadius: 12,
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
              }}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              <Save size={20} color="#FFFFFF" />
              <Text
                style={{
                  color: "#FFFFFF",
                  fontSize: 18,
                  fontWeight: "600",
                  marginLeft: 8,
                }}
              >
                {isLoading ? "Adding Member..." : "Add Member"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingAnimatedView>
  );
}
